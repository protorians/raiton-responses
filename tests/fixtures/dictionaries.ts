import {defineResponses, error, success} from "../../source/index.ts"

const SampleResponses = defineResponses({
  name: "sample",
  domain: 0x100,
  entries: {
    ok: success({status: 200, message: "OK"}),
    failed: error({status: 500, message: "Failed"}),
  },
})

export const SecondResponses = defineResponses({
  name: "second",
  domain: 0x101,
  entries: {
    missing: error({status: 404, message: "Missing"}),
  },
})

export default SampleResponses
