import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  appName: 'refine',
  permissions: [
    { name: 'clipboard', access: 'read' },
  ],
  navigationBar: {
    withBackButton: true,
    withHomeButton: true,
  },
  webView: {
    allowsInlineMediaPlayback: true,
    allowsBackForwardNavigationGestures: true,
  },
  webBundleDir: 'out',
});
