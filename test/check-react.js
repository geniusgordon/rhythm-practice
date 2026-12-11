import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true},appType:'custom'});
try {await server.ssrLoadModule('/test/react-render.check.jsx');}
finally {await server.close();}
