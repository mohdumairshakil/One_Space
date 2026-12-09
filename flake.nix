{
  description = "One_Space — local-first conversational AI workflow architect";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs =
    { self, nixpkgs }:
    let
      defaultModel = "qwen2.5:3b";
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "x86_64-darwin"
        "aarch64-darwin"
      ];

      perSystem =
        system:
        let
          pkgs = nixpkgs.legacyPackages.${system};
          inherit (pkgs) lib;

          # Installed once into the Nix store and reused by the real build.
          # Refresh with: nix build .#default (the error prints the new hash)
          bunDepsHash = "sha256-Ta3WE3cB6yKx4I9F+/CmT0XMQL0CtCEp+vXPRWBW4l8=";

          bunDeps = pkgs.stdenvNoCC.mkDerivation {
            pname = "one-space-node-modules";
            version = "0.1.0";
            src = self;
            nativeBuildInputs = [ pkgs.bun ];
            dontConfigure = true;
            dontFixup = true;
            buildPhase = ''
              runHook preBuild
              export HOME="$TMPDIR"
              export BUN_INSTALL_CACHE_DIR="$TMPDIR/bun-cache"
              bun install --frozen-lockfile --ignore-scripts --no-progress
              runHook postBuild
            '';
            installPhase = ''
              runHook preInstall
              mkdir -p "$out"
              cp -a node_modules "$out/node_modules"
              runHook postInstall
            '';
            outputHashMode = "recursive";
            outputHashAlgo = "sha256";
            outputHash = bunDepsHash;
          };

          one-space = pkgs.stdenvNoCC.mkDerivation {
            pname = "one-space";
            version = "0.1.0";
            src = self;

            nativeBuildInputs = [
              pkgs.bun
              pkgs.nodejs
              pkgs.makeWrapper
            ];

            buildPhase = ''
              runHook preBuild
              export HOME="$TMPDIR"
              export BUN_INSTALL_CACHE_DIR="$TMPDIR/bun-cache"
              cp -a ${bunDeps}/node_modules .
              chmod -R u+w node_modules

              # Call the JS entry points through Node directly: the copied
              # .bin shims use `#!/usr/bin/env node`, which does not exist
              # inside the Nix build sandbox.
              node ./node_modules/vite/bin/vite.js build

              # Bundle the Express server (Express + dotenv included) so the
              # runtime closure only needs Node. Vite stays dev-only.
              node ./node_modules/esbuild/bin/esbuild server.ts \
                --bundle \
                --platform=node \
                --format=cjs \
                --target=node20 \
                --outfile=dist-server/server.cjs \
                --external:vite
              runHook postBuild
            '';

            installPhase = ''
              runHook preInstall
              mkdir -p "$out/lib/one-space" "$out/bin"
              cp -a dist dist-server "$out/lib/one-space/"

              makeWrapper ${pkgs.nodejs}/bin/node "$out/bin/one-space" \
                --add-flags "$out/lib/one-space/dist-server/server.cjs" \
                --set NODE_ENV production \
                --set ONE_SPACE_DIST "$out/lib/one-space/dist" \
                --set-default PORT 3000 \
                --set-default OLLAMA_BASE_URL http://127.0.0.1:11434 \
                --set-default OLLAMA_MODEL ${lib.escapeShellArg defaultModel}
              runHook postInstall
            '';

            meta = {
              description = "Local-first AI workflow studio powered by an open-source model";
              homepage = "https://github.com/mohdumairshakil/One_Space";
              license = lib.licenses.asl20;
              mainProgram = "one-space";
              platforms = systems;
            };
          };

          # `nix run .` — starts Ollama if needed, pulls the model on first run,
          # then launches the production server.
          launcher = pkgs.writeShellApplication {
            name = "one-space-local";
            runtimeInputs = [
              one-space
              pkgs.ollama
              pkgs.curl
              pkgs.coreutils
            ];
            text = ''
              MODEL="''${OLLAMA_MODEL:-${defaultModel}}"
              BASE="''${OLLAMA_BASE_URL:-http://127.0.0.1:11434}"

              case "$BASE" in
                http://*) HOSTPORT="''${BASE#http://}" ;;
                https://*) HOSTPORT="''${BASE#https://}" ;;
                *) HOSTPORT="$BASE" ;;
              esac
              export OLLAMA_HOST="''${OLLAMA_HOST:-$HOSTPORT}"
              export OLLAMA_MODEL="$MODEL"
              export OLLAMA_BASE_URL="$BASE"

              if ! curl -fsS --max-time 2 "$BASE/api/tags" >/dev/null 2>&1; then
                case "$BASE" in
                  *127.0.0.1*|*localhost*)
                    echo "Starting local Ollama daemon..."
                    ollama serve >"''${TMPDIR:-/tmp}/one-space-ollama.log" 2>&1 &
                    OLLAMA_PID=$!
                    trap 'kill "$OLLAMA_PID" 2>/dev/null || true' EXIT INT TERM
                    for _ in $(seq 1 60); do
                      if curl -fsS --max-time 1 "$BASE/api/tags" >/dev/null 2>&1; then
                        break
                      fi
                      sleep 0.5
                    done
                    ;;
                  *)
                    echo "Ollama is not reachable at $BASE." >&2
                    echo "Start Ollama there first, then run this command again." >&2
                    exit 1
                    ;;
                esac
              fi

              if ! ollama show "$MODEL" >/dev/null 2>&1; then
                echo "Pulling local open-source model $MODEL (first run only)..."
                if ! ollama pull "$MODEL"; then
                  echo "Warning: could not pull $MODEL; One_Space will use bundled fallback blueprints." >&2
                fi
              fi

              echo "Starting One_Space on http://localhost:''${PORT:-3000}"
              exec one-space
            '';
          };
        in
        {
          packages = {
            default = one-space;
            inherit one-space;
          };

          apps.default = {
            type = "app";
            program = "${launcher}/bin/one-space-local";
          };

          devShells.default = pkgs.mkShell {
            packages = [
              pkgs.bun
              pkgs.nodejs
              pkgs.ollama
              pkgs.curl
              pkgs.git
            ];
            shellHook = ''
              export OLLAMA_MODEL="''${OLLAMA_MODEL:-${defaultModel}}"
              export OLLAMA_BASE_URL="''${OLLAMA_BASE_URL:-http://127.0.0.1:11434}"
              echo "One_Space development shell"
              echo "  1. bun install"
              echo "  2. ollama serve &"
              echo "  3. ollama pull \$OLLAMA_MODEL"
              echo "  4. bun run dev"
            '';
          };
        };
    in
    {
      packages = nixpkgs.lib.genAttrs systems (system: (perSystem system).packages);
      apps = nixpkgs.lib.genAttrs systems (system: (perSystem system).apps);
      devShells = nixpkgs.lib.genAttrs systems (system: (perSystem system).devShells);

      nixosModules.default =
        { config, lib, pkgs, ... }:
        let
          cfg = config.services.one-space;
        in
        {
          options.services.one-space = {
            enable = lib.mkEnableOption "One_Space local AI workflow studio";

            package = lib.mkOption {
              type = lib.types.package;
              default = self.packages.${pkgs.stdenv.hostPlatform.system}.default;
              description = "The One_Space package to run.";
            };

            port = lib.mkOption {
              type = lib.types.port;
              default = 3000;
              description = "Port the One_Space web server listens on.";
            };

            model = lib.mkOption {
              type = lib.types.str;
              default = defaultModel;
              description = "Ollama model tag used by the chatbot.";
            };

            ollama = {
              enable = lib.mkOption {
                type = lib.types.bool;
                default = true;
                description = "Enable and connect to the local Ollama daemon.";
              };

              url = lib.mkOption {
                type = lib.types.str;
                default = "http://127.0.0.1:11434";
                description = "Base URL of the Ollama API.";
              };
            };

            openFirewall = lib.mkOption {
              type = lib.types.bool;
              default = false;
              description = "Open the One_Space port in the NixOS firewall.";
            };
          };

          config = lib.mkIf cfg.enable {
            services.ollama = lib.mkIf cfg.ollama.enable {
              enable = true;
            };

            systemd.services.one-space = {
              description = "One_Space local AI workflow studio";
              wantedBy = [ "multi-user.target" ];
              after = [ "network.target" ] ++ lib.optional cfg.ollama.enable "ollama.service";
              wants = lib.optional cfg.ollama.enable "ollama.service";

              environment = {
                NODE_ENV = "production";
                PORT = toString cfg.port;
                OLLAMA_MODEL = cfg.model;
                OLLAMA_BASE_URL = cfg.ollama.url;
                OLLAMA_HOST = lib.removePrefix "http://" (
                  lib.removePrefix "https://" (lib.removeSuffix "/" cfg.ollama.url)
                );
                ONE_SPACE_DIST = "${cfg.package}/lib/one-space/dist";
              };

              preStart = lib.mkIf cfg.ollama.enable ''
                ${pkgs.ollama}/bin/ollama show ${lib.escapeShellArg cfg.model} >/dev/null 2>&1 || \
                  ${pkgs.ollama}/bin/ollama pull ${lib.escapeShellArg cfg.model}
              '';

              serviceConfig = {
                ExecStart = "${cfg.package}/bin/one-space";
                DynamicUser = true;
                Restart = "on-failure";
                RestartSec = 3;
              };
            };

            networking.firewall.allowedTCPPorts = lib.optional cfg.openFirewall cfg.port;
          };
        };
    };
}
