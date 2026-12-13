// File storage (images, attachments) on R2, matching AppFlowy-Cloud's
// /api/file_storage/{workspace_id}/... routes (src/api/file_storage.rs).
// Objects are stored at  {workspace_id}/{parent_dir}/{file_id}  (v1 API) or
// {workspace_id}/{file_id}  (old API). Membership is checked by the caller.

const ok = (data) => Response.json(data === undefined ? { code: 0, message: '' } : { data, code: 0, message: '' });
const fail = (code, message, status = 200) => Response.json({ code, message }, { status });

const EXT = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/svg+xml': 'svg',
  'application/pdf': 'pdf', 'video/mp4': 'mp4', 'audio/mpeg': 'mp3', 'text/plain': 'txt',
};

async function contentId(bytes, mime) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const b64 = btoa(String.fromCharCode(...hash)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const ext = EXT[(mime || '').split(';')[0].trim()];
  return ext ? `${b64}.${ext}` : b64;
}

function metadataJson(workspaceId, fileId, obj) {
  return {
    workspace_id: workspaceId,
    file_id: fileId,
    file_type: obj.httpMetadata?.contentType || 'application/octet-stream',
    file_size: obj.size,
    modified_at: obj.uploaded.toISOString(),
  };
}

async function serveObject(env, key, request) {
  const obj = await env.FILES.get(key);
  if (!obj) return new Response(null, { status: 404 });
  const since = request.headers.get('if-modified-since');
  if (since && Date.parse(since) >= Math.floor(obj.uploaded.getTime() / 1000) * 1000) {
    return new Response(null, { status: 304 });
  }
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('etag', obj.httpEtag);
  headers.set('last-modified', obj.uploaded.toUTCString());
  headers.set('cache-control', 'private, max-age=31536000, immutable');
  return new Response(obj.body, { headers });
}

// rest = path after /api/file_storage/{workspace_id}
export async function handleFiles(request, env, workspaceId, rest) {
  const m = request.method;
  const seg = rest.split('/').filter(Boolean).map(decodeURIComponent);
  const type = request.headers.get('content-type') || 'application/octet-stream';

  // v1: /v1/blob/{parent_dir}  and  /v1/blob/{parent_dir}/{file_id}
  if (seg[0] === 'v1' && seg[1] === 'blob') {
    const parent = seg[2];
    if (!parent) return fail(1008, 'missing parent_dir', 400);
    if (seg.length === 3 && m === 'PUT') {
      const bytes = await request.arrayBuffer();
      const fileId = await contentId(bytes, type);
      await env.FILES.put(`${workspaceId}/${parent}/${fileId}`, bytes, { httpMetadata: { contentType: type } });
      return ok({ file_id: fileId });
    }
    if (seg.length === 4) {
      const key = `${workspaceId}/${parent}/${seg[3]}`;
      if (m === 'GET') return serveObject(env, key, request);
      if (m === 'DELETE') { await env.FILES.delete(key); return ok(); }
    }
  }
  if (seg[0] === 'v1' && seg[1] === 'metadata' && seg.length === 4 && m === 'GET') {
    const obj = await env.FILES.head(`${workspaceId}/${seg[2]}/${seg[3]}`);
    return obj ? ok(metadataJson(workspaceId, seg[3], obj)) : fail(-2, 'file not found');
  }

  // old API: /blob/{file_id}, /metadata/{file_id}
  if (seg[0] === 'blob' && seg.length === 2) {
    const key = `${workspaceId}/${seg[1]}`;
    if (m === 'PUT') {
      await env.FILES.put(key, await request.arrayBuffer(), { httpMetadata: { contentType: type } });
      return ok({ file_id: seg[1] });
    }
    if (m === 'GET') return serveObject(env, key, request);
    if (m === 'DELETE') { await env.FILES.delete(key); return ok(); }
  }
  if (seg[0] === 'metadata' && seg.length === 2 && m === 'GET') {
    const obj = await env.FILES.head(`${workspaceId}/${seg[1]}`);
    return obj ? ok(metadataJson(workspaceId, seg[1], obj)) : fail(-2, 'file not found');
  }

  // multipart upload (large files)
  if (seg[0] === 'create_upload' && m === 'POST') {
    const req = await request.json();
    const key = `${workspaceId}/${req.parent_dir}/${req.file_id}`;
    const upload = await env.FILES.createMultipartUpload(key, { httpMetadata: { contentType: req.content_type } });
    return ok({ file_id: req.file_id, upload_id: upload.uploadId });
  }
  if (seg[0] === 'upload_part' && seg.length === 5 && m === 'PUT') {
    const [, parent, fileId, uploadId, partNum] = seg;
    const upload = env.FILES.resumeMultipartUpload(`${workspaceId}/${parent}/${fileId}`, uploadId);
    const part = await upload.uploadPart(Number(partNum), await request.arrayBuffer());
    return ok({ e_tag: part.etag, part_num: Number(partNum) });
  }
  if (seg[0] === 'complete_upload' && m === 'PUT') {
    const req = await request.json();
    const upload = env.FILES.resumeMultipartUpload(`${workspaceId}/${req.parent_dir}/${req.file_id}`, req.upload_id);
    await upload.complete(req.parts.map((p) => ({ partNumber: p.part_number, etag: p.e_tag })));
    return ok();
  }

  // usage / listing
  if ((seg[0] === 'usage' || seg[0] === 'blobs') && m === 'GET') {
    let cursor;
    let total = 0;
    const blobs = [];
    do {
      const page = await env.FILES.list({ prefix: `${workspaceId}/`, cursor, include: ['httpMetadata'] });
      for (const o of page.objects) {
        total += o.size;
        if (seg[0] === 'blobs') blobs.push(metadataJson(workspaceId, o.key.split('/').pop(), o));
      }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    return seg[0] === 'usage' ? ok({ consumed_capacity: total }) : ok(blobs);
  }
  return null;
}
