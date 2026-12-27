import {defineResponses, error, success} from "../../source/index.ts"

export const OneResponses = defineResponses({
  name: "one",
  domain: 0x030,
  entries: {
    ok: success({status: 200, message: "OK"}),
  },
})

export const TwoResponses = defineResponses({
  name: "two",
  domain: 0x030,
  entries: {
    bad: error({status: 400, message: "Bad"}),
  },
})
