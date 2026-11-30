# REM ORACLE source capsule

The files under `source/` are ordered Base64 chunks of the verified REM ORACLE web tester source archive.

Cloudflare concatenates the chunks, decodes the archive, installs dependencies, and performs the real Expo Web export.

This bootstrap format is temporary. It lets the exact verified source checkpoint deploy while the normal developer workstation bridge is being restored. The permanent tester URL and Access policy do not depend on this storage format.