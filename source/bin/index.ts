#!/usr/bin/env bun
import "reflect-metadata"
import {ResponsesCliService} from "../cli/service.ts"

const service = new ResponsesCliService(process.cwd())
const result = await service.run(process.argv.slice(2))
if (result.stdout) process.stdout.write(result.stdout)
if (result.stderr) process.stderr.write(result.stderr)
process.exit(result.exitCode)
