import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { getReport, type ReportName, type ReportParams } from "@/services/operations/report.service"
import { operationsKeys } from "./operations.keys"

/** Reports are computed on request from verified money and bookings; a minute old is fine while reading one. */
export function useReport<N extends ReportName>(businessId: string, name: N, params: ReportParams) {
  return useQuery({
    queryKey: operationsKeys.report(businessId, name, params),
    queryFn: ({ signal }) => getReport(businessId, name, params, signal),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
}
