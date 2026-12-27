export function canPrompt(options: Record<string, any> = {}): boolean {
  if (!process.stdin.isTTY || !process.stdout.isTTY) return false
  if (options.json) return false
  return options.interactive === true
}

export interface PromptInitResult {
  name: string
  domain: string
}

export async function promptInit(): Promise<PromptInitResult | null> {
  let inquirer: any
  try {
    const imported: any = await import("inquirer")
    inquirer = imported.default ?? imported
  } catch {
    throw new Error("Le paquet `inquirer` est requis pour le mode interactif.")
  }
  try {
    const answer = await inquirer.prompt([
      {type: "input", name: "name", message: "Nom du dictionnaire", default: "app"},
      {type: "input", name: "domain", message: "Domaine (0x000–0xFFF)", default: "0x100"},
    ])
    return {name: String(answer.name ?? "app"), domain: String(answer.domain ?? "0x100")}
  } catch (error: any) {
    if (error?.name === "ExitPromptError" || String(error?.message ?? "").includes("User force closed")) {
      return null
    }
    throw error
  }
}
