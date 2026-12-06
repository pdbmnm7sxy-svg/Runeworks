import { createServer, getServerPort, reddit } from '@devvit/web/server';

createServer(async (request, response) => {
  response.setHeader('Content-Type', 'application/json');
  if (request.method !== 'POST' || request.url !== '/internal/menu/post') {
    response.writeHead(404).end('{}');
    return;
  }
  try {
    const post = await reddit.submitCustomPost({ title: 'Runeworks | The daily workshop', entry: 'default' });
    response.end(JSON.stringify({ navigateTo: post.url }));
  } catch (error) {
    console.error('Post creation failed', error);
    response.writeHead(500).end(JSON.stringify({ showToast: 'Could not create this post. Please try again.' }));
  }
}).listen(getServerPort());
