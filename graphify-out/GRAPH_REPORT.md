# Graph Report - balance-system  (2026-09-01)

## Corpus Check
- Corpus is ~23,376 words - fits in a single context window. You may not need a graph.

## Summary
- 355 nodes · 917 edges · 12 communities
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10

## God Nodes (most connected - your core abstractions)
1. `loadParams()` - 44 edges
2. `BalanceSocketClient` - 26 edges
3. `saveParams()` - 24 edges
4. `registerHttpEndpoints()` - 23 edges
5. `bindEvents()` - 21 edges
6. `t()` - 19 edges
7. `resolveBalanceCurrency()` - 15 edges
8. `renderViewers()` - 13 edges
9. `findViewer()` - 13 edges
10. `executeSpendCommand()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `buildSyncCatalog()` --calls--> `resolveAddonCatalogMeta()`  [EXTRACTED]
  src/triggers/catalog.ts → src/addons/catalog-meta.ts
- `restoreViewersFromBackup()` --calls--> `saveParams()`  [EXTRACTED]
  src/backend/backup.ts → src/balance/store.ts
- `connectBalanceSocket()` --calls--> `BalanceSocketClient`  [EXTRACTED]
  src/backend/sync.ts → src/backend/socket.ts
- `buildSyncPayload()` --calls--> `resolveBalanceCurrency()`  [EXTRACTED]
  src/backend/sync.ts → src/balance/currency.ts
- `registerBackendSession()` --calls--> `saveParams()`  [EXTRACTED]
  src/backend/sync.ts → src/balance/store.ts

## Import Cycles
- None detected.

## Communities (12 total, 0 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.09
Nodes (55): adjustViewerBalance(), apiFetch(), applyLocale(), applyMergeFieldFromSource(), AppState, bindEvents(), BulkAmountMode, bulkMergeViewers (+47 more)

### Community 1 - "Community 1"
Cohesion: 0.10
Nodes (45): clearAddonCatalogMetaCache(), resyncBackend(), resolveBalanceCurrency(), AppConfigSnapshot, AppTriggerRule, convertAmount(), convertManualShopItems(), convertShopTrigger() (+37 more)

### Community 2 - "Community 2"
Cohesion: 0.09
Nodes (43): applyBulkViewerAction(), BulkViewerAction, BulkViewerRef, matchesViewerRef(), MergePayload, resolveBulkTargets(), convertToBalanceCurrency(), DonationRecordPayload (+35 more)

### Community 3 - "Community 3"
Cohesion: 0.10
Nodes (34): AppConfig, currencyOptions(), registerBalanceConfig(), ADDON_ID, AUTH_SERVER_LOCAL_URL, AUTH_SERVER_RU_URL, BALANCE_API_PATH, BALANCE_SOCKET_NAMESPACE (+26 more)

### Community 4 - "Community 4"
Cohesion: 0.11
Nodes (11): AddonWebSocket, BalanceSocketClient, BalanceSocketReconnectContext, BalanceSocketReconnectReason, EngineOpenPayload, NamespaceConnectedHook, parseNamespacedPayload(), ReconnectHook (+3 more)

### Community 5 - "Community 5"
Cohesion: 0.06
Nodes (33): app_version, author, depends_on, description, en, ru, uk, icon (+25 more)

### Community 6 - "Community 6"
Cohesion: 0.17
Nodes (27): BackupApiResponse, bindViewerBackupOnSave(), fetchViewerBackup(), normalizeBackupViewers(), parseBackupResponse(), restoreViewersFromBackup(), scheduleViewerBackup(), shouldAttemptViewerRestore() (+19 more)

### Community 7 - "Community 7"
Cohesion: 0.12
Nodes (15): dist, ES2020, node_modules, @rocketman-streamkit/types/addon.d.ts, src/app.ts, ./src/**/*.ts, compilerOptions, lib (+7 more)

### Community 8 - "Community 8"
Cohesion: 0.21
Nodes (15): AddonManifestJson, binaryStringToBase64(), buildCatalogIconUrl(), buildCatalogManifestUrl(), bytesToBase64(), encodeCatalogRepoPath(), fetchCatalogIconBase64(), InstalledAddonRecord (+7 more)

### Community 9 - "Community 9"
Cohesion: 0.13
Nodes (14): description, devDependencies, esbuild, @rocketman-streamkit/types, typescript, esbuild, name, private (+6 more)

### Community 10 - "Community 10"
Cohesion: 0.50
Nodes (3): dist, root, src

## Knowledge Gaps
- **97 isolated node(s):** `id`, `en`, `ru`, `uk`, `en` (+92 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 105 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `BalanceSocketClient` connect `Community 4` to `Community 6`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **Why does `ADDON_ID` connect `Community 3` to `Community 8`, `Community 0`, `Community 6`, `Community 1`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **Why does `loadParams()` connect `Community 6` to `Community 1`, `Community 2`, `Community 3`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `bindEvents()` (e.g. with `openBulkMergeDialog()` and `openImportDialog()`) actually correct?**
  _`bindEvents()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `id`, `en`, `ru` to the rest of the system?**
  _97 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.09273182957393483 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.10304789550072568 - nodes in this community are weakly interconnected._