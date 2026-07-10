## 1. Setup & Project Initialization

- [x] 1.1 Create a temporary Vite React TS project and copy files to root to avoid touching `.agent` or `openspec` folders
- [x] 1.2 Update package.json to include dependencies `yaml`, `lucide-react` and local dev dependency `wrangler`
- [x] 1.3 Configure vite.config.ts and tsconfig files
- [x] 1.4 Install dependencies

## 2. Cloudflare Functions Backend API

- [x] 2.1 Implement auth middleware in `functions/api/_middleware.ts` to protect admin API routes using a shared secret
- [x] 2.2 Implement CRUD endpoints for fragments in `functions/api/fragments.ts` linking metadata to KV and contents to R2
- [x] 2.3 Implement CRUD endpoints for profiles in `functions/api/profiles.ts` to store composition and token lookup in KV
- [x] 2.4 Implement dynamic config subscription generation endpoint at `functions/sub/[token].ts` with YAML-aware merging

## 3. Frontend UI App

- [x] 3.1 Implement core dashboard UI layout and index.css with sleek dark themes
- [x] 3.2 Implement fragment management view in `src/components/FragmentsManager.tsx` with live YAML syntax validation
- [x] 3.3 Implement profile composition view in `src/components/ProfilesManager.tsx` supporting ordering and subscription link display

## 4. Verification

- [x] 4.1 Launch Wrangler emulator locally and verify endpoints using curl
- [x] 4.2 Perform full verification of frontend UI actions and verify dynamic subscription configuration file merging
