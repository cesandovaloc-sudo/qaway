export const QawayGuardsPlugin = async () => {
  return {
    "tool.execute.before": async (
      input: { tool: string },
      output: { args?: Record<string, unknown> }
    ) => {
      const tool = (input?.tool || "").toLowerCase();
      const args = output?.args || {};

      // 1. Bloqueo de comandos destructivos y build en bash/shell
      if (tool === "bash" || tool === "shell" || tool === "run_command") {
        const cmd = String(args.command || args.CommandLine || "");
        if (
          /\bgit\s+(reset|clean|restore|revert|push\s+--force|push\s+-f)\b/i.test(cmd) ||
          /\bnpm\s+run\s+build\b|\bvite\s+build\b/i.test(cmd)
        ) {
          throw new Error(
            `BLOQUEO QAWAY GUARD: Comando prohibido por AGENTS.md ("${cmd}").`
          );
        }
      }

      // 2. Bloqueo de rutas protegidas y desviaciones UI en write/edit
      if (tool === "write" || tool === "edit" || tool === "write_file" || tool === "edit_file") {
        const filePath = String(args.filePath || args.path || args.Path || "").replace(/\\/g, "/");
        if (
          filePath.endsWith(".env") ||
          filePath.includes(".env.local") ||
          filePath.endsWith("src/router/AppRouter.jsx") ||
          /(^|\/)(logs|_docs)\//i.test(filePath) ||
          filePath.includes(".agents/skills/")
        ) {
          throw new Error(
            `BLOQUEO QAWAY GUARD: Ruta protegida o prohibida ("${filePath}").`
          );
        }

        const content = String(
          args.content || args.newString || args.Replacement || args.Content || ""
        );
        if ((filePath.endsWith(".tsx") || filePath.endsWith(".jsx")) && content) {
          if (/\btext-\[(9|10|11)px\]/.test(content)) {
            throw new Error(`BLOQUEO QAWAY GUARD: text-[9|10|11px] prohibido en ${filePath}.`);
          }
          if (/@ts-ignore\b|@ts-expect-error\b/.test(content)) {
            throw new Error(`BLOQUEO QAWAY GUARD: @ts-ignore / @ts-expect-error prohibido en ${filePath}.`);
          }
          if (/style=\{\{[^}]*fontSize/i.test(content)) {
            throw new Error(`BLOQUEO QAWAY GUARD: fontSize inline prohibido en ${filePath}.`);
          }
          if (filePath.includes("/3-academy/src/")) {
            if (/from\s+['"][^'"]*3-bootcamp/i.test(content)) {
              throw new Error(`BLOQUEO QAWAY GUARD: Import cruzado a 3-bootcamp en ${filePath}.`);
            }
            if (/\bfont-mono\b/.test(content)) {
              throw new Error(`BLOQUEO QAWAY GUARD: font-mono prohibido en ${filePath}.`);
            }
            if (
              /(?:^|[^\w.])(alert|confirm|prompt)\s*\(|window\.(alert|confirm|prompt)\s*\(/m.test(
                content
              )
            ) {
              throw new Error(
                `BLOQUEO QAWAY GUARD: Diálogo nativo (alert/confirm/prompt) prohibido en ${filePath}.`
              );
            }
            const badTextXs = content
              .split("\n")
              .findIndex((l) => /\btext-xs\b/.test(l) && !/badge/i.test(l));
            if (badTextXs !== -1) {
              throw new Error(
                `BLOQUEO QAWAY GUARD: text-xs fuera de .badge en ${filePath} (línea ${badTextXs + 1}).`
              );
            }
          }
        }
      }
    },
  };
};
