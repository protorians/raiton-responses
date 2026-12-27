import {defineCli} from "raiton/core"
import {ResponsesCommand} from "./source/commands/definitions.ts"

export default defineCli({
  // Explicit empty packages prevent the harvester from treating `commands`
  // as a package reference on this Raiton version.
  packages: [],
  commands: [ResponsesCommand],
})
