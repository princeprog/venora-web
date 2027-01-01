import { useMutation } from "@tanstack/react-query"

import { submitDemoRequest, type DemoRequestInput } from "@/services/demo-request/demo-request.service"

export function useSubmitDemoRequest() {
  return useMutation({ mutationFn: (input: DemoRequestInput) => submitDemoRequest(input) })
}
