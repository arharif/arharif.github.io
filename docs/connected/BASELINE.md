# Connected experiences baseline

Production revision 5062f24bf4f27a103dac4df8f1e8f7bce22a1df6 is the rollback point. The branch starts with 702 tracked files. React Router has a public shell, a separate Academic application and protected publishing routes. Vite and Node 24 generate CSP-protected Pages documents. A main push deploys through GitHub Actions.

The original three links and heading, About Me, CMS, Studio editors, article records, authentication and database migrations remain in place. The protected file manifest captures the starting bytes. Review the manifest intentionally when authorising later changes. Existing browser tests cover keyboard navigation, visual identity, public catalogue recovery and isolated sign-in, preview, editing and publication. No production content is used in fixture tests.

The public catalogue already filters by publication and has retry and limited states. Keep it separate from the new exhibition content. Keep Academic projects and the 35-game IndexedDB store on their existing schemas. Use distinct local keys for new activity. Additional routes must have direct HTML entry points, search and assistant links. Preserve WebGL loss recovery and provide non-WebGL paths for all new activities.
