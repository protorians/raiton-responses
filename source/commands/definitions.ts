import "reflect-metadata"
import type {Command} from "commander"
import {RaitonCommand} from "raiton/core"
import {PACKAGE_VERSION} from "../config.ts"
import {ResponsesCliService} from "../cli/service.ts"

export interface ResponsesCliProgramDeps {
  execute: (command: string, options: Record<string, any>) => Promise<unknown> | unknown
}

function action(
  execute: ResponsesCliProgramDeps["execute"],
  commandKey: string,
  positional?: string,
) {
  return async (...args: any[]): Promise<void> => {
    const command = args[args.length - 1] as Command
    const options: Record<string, any> = {
      ...(typeof command?.opts === "function" ? command.opts() : (args[args.length - 2] ?? {})),
    }
    if (positional && typeof args[0] === "string") options[positional] = args[0]
    await execute(commandKey, options)
  }
}

function collectFiles(value: string, previous: string[] = []): string[] {
  return [...previous, value]
}

export function createResponsesCliProgram(
  program: Command,
  deps: ResponsesCliProgramDeps,
): Command {
  const execute = deps.execute

  program
    .command("init")
    .description("Échafaude un dictionnaire de réponses dans source/responses.ts")
    .option("--name <nom>", "Nom du dictionnaire", "app")
    .option("--domain <domaine>", "Domaine 0x000–0xFFF")
    .option("--dir <dossier>", "Répertoire cible")
    .option("--file <fichier>", "Fichier cible", "source/responses.ts")
    .option("--force", "Remplace le fichier existant")
    .option("--interactive", "Pose les questions manquantes sur un terminal")
    .option("--json", "Sortie JSON")
    .action(action(execute, "init"))

  program
    .command("list")
    .description("Liste les réponses déclarées")
    .option("--file <chemin>", "Fichier de dictionnaires (répétable)", collectFiles, [])
    .option("--json", "Sortie JSON")
    .action(action(execute, "list"))

  program
    .command("validate")
    .description("Valide les dictionnaires et détecte les collisions")
    .option("--file <chemin>", "Fichier de dictionnaires (répétable)", collectFiles, [])
    .option("--json", "Sortie JSON")
    .action(action(execute, "validate"))

  program
    .command("parse <code>")
    .description("Décode un code de réponse 32 bits")
    .option("--json", "Sortie JSON")
    .action(action(execute, "parse", "code"))

  program
    .command("docs")
    .description("Génère un tableau Markdown du catalogue")
    .option("--file <chemin>", "Fichier de dictionnaires (répétable)", collectFiles, [])
    .option("--json", "Sortie JSON")
    .action(action(execute, "docs"))

  return program
}

/**
 * Raiton command registration for `raiton responses ...`.
 */
export class ResponsesCommand extends RaitonCommand {
  readonly name = "responses"
  readonly description = "Dictionnaire de réponses codifiées (@raiton/responses)"
  readonly version = PACKAGE_VERSION

  register(): void {
    const existing = this.cli.commands.find(command => command.name() === "responses")
    const responses = existing ?? this.cli
      .command("responses")
      .description(this.description)
    createResponsesCliProgram(responses, {
      execute: async (command, options) => {
        return new ResponsesCliService(this.workdir).dispatch(command, options)
      },
    })
  }
}

export default ResponsesCommand
