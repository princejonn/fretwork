# Changelog

## 1.0.0 (2026-07-02)


### Features

* **proxy:** add artist and genre detail endpoints ([6e6dd4a](https://github.com/princejonn/fretwork/commit/6e6dd4aaf1a4b02258e12fee568922f1b624e62c))
* **proxy:** add artist/album/genre browse endpoints ([fce8d3d](https://github.com/princejonn/fretwork/commit/fce8d3d32d4b7f8298bed396e40b0c2c786267d9))
* **proxy:** add chart source search and restructure features/workers ([c56ee19](https://github.com/princejonn/fretwork/commit/c56ee199d19a142c32689e4fe6b5653c94374036))
* **proxy:** add enchor scan core, checkpoint, and ingest workers ([a9c038b](https://github.com/princejonn/fretwork/commit/a9c038be50bfaa01c019ef4977699d9faed033fe))
* **proxy:** add GET /config serving the lookup tables ([a9680b3](https://github.com/princejonn/fretwork/commit/a9680b335f8d59ffba323be5de7bbb760f2b5062))
* **proxy:** add offline capture-analysis tuning script ([fc2206e](https://github.com/princejonn/fretwork/commit/fc2206e8e3002f8209004de4b5076e1dff6bb7f2))
* **proxy:** add raw-capture conduit middleware + enchor client ([48c196b](https://github.com/princejonn/fretwork/commit/48c196b2525ecb240bd11b2b48d3413f012631cb))
* **proxy:** add setlist browse endpoints ([d99e0b4](https://github.com/princejonn/fretwork/commit/d99e0b4b1fbe94b9338ca249b43bee029448bee5))
* **proxy:** add the ingest loader (enriched graph → Postgres) ([41b321a](https://github.com/princejonn/fretwork/commit/41b321a536ec313c7cd6335ca862696052ee7162))
* **proxy:** adopt pylon keyValue source + useCache for search ([8b00bb7](https://github.com/princejonn/fretwork/commit/8b00bb76829a026507426b2c4f88dc9a20283d2f))
* **proxy:** album/genre/charter text filters in search ([85de9db](https://github.com/princejonn/fretwork/commit/85de9db8e0757928272f7e98382141b063d81581))
* **proxy:** author (charter) browse ([e81fe2d](https://github.com/princejonn/fretwork/commit/e81fe2d5accdf8d39387c3e40abed00ed803ed5f))
* **proxy:** author songs drill-down ([7903852](https://github.com/princejonn/fretwork/commit/7903852399b5ad7cd642b3a8b011772dfdb352d1))
* **proxy:** badge official charts in search ([d7193d8](https://github.com/princejonn/fretwork/commit/d7193d8f383cfdf762f3451c40726eb85fe9a4eb))
* **proxy:** build fortnite festival overlap setlists from captured feeds ([ca9752d](https://github.com/princejonn/fretwork/commit/ca9752d2541e15a7aa37e4a00f7d38e30703201c))
* **proxy:** catalog stats endpoint ([50c6ca6](https://github.com/princejonn/fretwork/commit/50c6ca6d0c86264639876eefd7e104d4f5e8d0dd))
* **proxy:** chart-level search filters + matching-charts-only nesting ([d9067c1](https://github.com/princejonn/fretwork/commit/d9067c112bd763ef25fa914710691a08ca65542d))
* **proxy:** denormalize dimension counts for sortable browse ([2e478f3](https://github.com/princejonn/fretwork/commit/2e478f3c3f170dabbcb04537d769ddce114eafcd))
* **proxy:** elevate Genre to a first-class per-song dimension ([c4f2510](https://github.com/princejonn/fretwork/commit/c4f2510f63203f84594ac9f739477bc752fee8b6))
* **proxy:** genre/artist drill-down browse routes ([9c9c055](https://github.com/princejonn/fretwork/commit/9c9c0553a0722cfab5e8b225a68404d1a158c914))
* **proxy:** implement POST /v1/search — projection + song-level filters ([b15ec3b](https://github.com/princejonn/fretwork/commit/b15ec3baa6852c56318c9cc3f1617cb558b3d088))
* **proxy:** model the Postgres schema as proteus entities ([fd1ac17](https://github.com/princejonn/fretwork/commit/fd1ac17a5b539d3ad32ff191d6809fc6c88e65c7))
* **proxy:** multi-provider oauth login + durable sessions ([a41fbdd](https://github.com/princejonn/fretwork/commit/a41fbddd230d484a54a12e37fdfcd790bd0160b6))
* **proxy:** normalize Artist and Album as first-class dimensions ([2ed5088](https://github.com/princejonn/fretwork/commit/2ed5088c7aa52e70cabeb3e1bf5a184415ce4bda))
* **proxy:** persist per-difficulty tiers and back the difficulties filter ([9d3b4ad](https://github.com/princejonn/fretwork/commit/9d3b4ad2439a0b6c632af4bc5b1170496153ef75))
* **proxy:** recently-updated charts feed ([2672c49](https://github.com/princejonn/fretwork/commit/2672c49361106bfb5c3e29e14544f83b2a4173c3))
* **proxy:** recover setlist-official songs from the full catalog ([8cac804](https://github.com/princejonn/fretwork/commit/8cac8040be62b1bb87ef62278c3e5e7e686d6c00))
* **proxy:** resolve canonical song identity from a song's charts ([890584d](https://github.com/princejonn/fretwork/commit/890584d02c415621f24c9d7b255e1c611de72b8c))
* **proxy:** scaffold pylon proxy via create-pylon ([65db417](https://github.com/princejonn/fretwork/commit/65db417c9a501f36688fba88373e0c80d8ac25d8))
* **proxy:** seed the config lookup tables ([0ac9cb8](https://github.com/princejonn/fretwork/commit/0ac9cb8d50ca04723fc6dedba3253e3818dd75bc))
* **proxy:** setlist/DLC ingestion + search setlists filter ([90f02b4](https://github.com/princejonn/fretwork/commit/90f02b4a2edf5a5a29ff9584fd63f594b7ddf42d))
* **proxy:** ship v1 as public — remove users, auth, sessions, subscriptions ([c1d3701](https://github.com/princejonn/fretwork/commit/c1d3701db0325c1b0781a4d6a5fb85f040fd16d4))
* **proxy:** transform raw enchor rows into enriched ChartInput ([fbd9e9b](https://github.com/princejonn/fretwork/commit/fbd9e9b89dc55705c2fd4a4f9a203de797198da8))
* **proxy:** two-level wiki-authoritative setlists, data-driven ([1157959](https://github.com/princejonn/fretwork/commit/115795970476799a03a280fea0a10bf83518c264))
* **proxy:** user subscriptions (song/chart/author/setlist) ([4537950](https://github.com/princejonn/fretwork/commit/4537950a0f3a7f344d917e64296c6975269206a0))
* **proxy:** wire POST /search with a stub handler ([09619e0](https://github.com/princejonn/fretwork/commit/09619e0b0042b13468c0dc872cc4e2328c5b853b))


### Bug Fixes

* **proxy:** auth security + consistency fixes from review ([207a787](https://github.com/princejonn/fretwork/commit/207a78737dc0e3cbe8c734867ec26d922cfe34e3))
* **proxy:** declare @lindorm/worker as a direct dependency ([8da922c](https://github.com/princejonn/fretwork/commit/8da922c8d9445015c7fb0a376cd2f7bc67aee94e))
* **proxy:** give wiki-less setlist games a track child; scrub rb3 debug rows ([c040af7](https://github.com/princejonn/fretwork/commit/c040af7860f34f6903084d2a029a2aa1a2826c0c))
* **proxy:** honor search sort + reject unbacked filters, add integration test ([8ae3035](https://github.com/princejonn/fretwork/commit/8ae30353b9a989124e8fd6ce2fbe618599275010))


### Performance

* **proxy:** cache config lookup tables for 6h via proteus @Cache ([059ba22](https://github.com/princejonn/fretwork/commit/059ba22ad9981ca8098ddc2abf3dd4208a55c5e8))
* **proxy:** index search join/sort columns; store NPS as REAL ([2cf4f1c](https://github.com/princejonn/fretwork/commit/2cf4f1c4a09f8cc5d8472a5e73ca2cc7d9c58af9))
* **proxy:** per-page Redis cache for search ([ba5beb6](https://github.com/princejonn/fretwork/commit/ba5beb6fff89b628305846808afd8e4f6f9a8c8c))
