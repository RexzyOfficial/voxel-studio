import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
// WebGL on CPU-only machines (GitHub Actions). Override with env REMOTION_GL=angle|swiftshader if needed.
Config.setChromiumOpenGlRenderer((process.env.REMOTION_GL as any) || 'swangle');
Config.setDelayRenderTimeoutInMilliseconds(120000);
