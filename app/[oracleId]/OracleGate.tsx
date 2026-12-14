"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { isAddress } from "viem"
import { ShieldAlert } from "lucide-react"
import { OracleDetailsSkeleton } from "@/components/OracleDetailsSkeleton"
import { Button } from "@/components/ui/button"
import { useFactoryOracleStatus } from "@/hooks/useOracles"
import InteractionClient from "./InteractionClient"

interface GateMessageProps {
  title: string
  description: string
  retry?: { label: string; onClick: () => void }
}

function GateMessage({ title, description, retry }: GateMessageProps) {
  return (
    <div className="min-h-screen bg-zinc-950 font-sans text-white">
      <div className="container mx-auto px-6 pt-36 pb-12">
        <div className="text-center py-20" role="alert">
          <div className="text-red-400 mb-6">
            <ShieldAlert className="h-16 w-16 mx-auto mb-4 opacity-50" />
          </div>
          <p className="text-xl text-red-400 mb-2 font-medium">{title}</p>
          <p className="text-sm text-muted-foreground mb-8 max-w-xl mx-auto">{description}</p>
          <div className="flex items-center justify-center gap-6">
            {retry && (
              <Button type="button" variant="outline" onClick={retry.onClick}>
                {retry.label}
              </Button>
            )}
            <Link href="/explorer" className="text-primary hover:text-primary/80 font-medium hover:underline transition-colors">
              Back to Explorer
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

interface VerifiedOracleProps {
  oracleAddress: string
  chainId: number
}

function VerifiedOracle({ oracleAddress, chainId }: VerifiedOracleProps) {
  const { status, retry } = useFactoryOracleStatus(oracleAddress, chainId)

  if (status === "verified") {
    return <InteractionClient />
  }

  if (status === "checking") {
    return <OracleDetailsSkeleton />
  }

  if (status === "no-factory") {
    return (
      <GateMessage
        title="No oracle factory on this network"
        description={`Orb has no oracle factory on chain ${chainId}, so this address cannot be verified. Approvals and transactions are disabled.`}
      />
    )
  }

  if (status === "error") {
    return (
      <GateMessage
        title="Could not verify this oracle"
        description={`The oracle list could not be loaded from chain ${chainId}. Approvals and transactions stay disabled until the address is verified.`}
        retry={{ label: "Try again", onClick: retry }}
      />
    )
  }

  return (
    <GateMessage
      title="Oracle not verified"
      description={`This address was not found among the Orb factory's oracles on chain ${chainId}. Approvals and transactions are disabled.`}
      retry={{ label: "Check again", onClick: retry }}
    />
  )
}

// Shows the oracle page only for addresses created by the Orb factories on the URL's chain.
export default function OracleGate() {
  const search = useSearchParams()
  const oracleParam = search.get("oracle")
  const chainIdParam = search.get("chainId")
  const chainId = chainIdParam && /^[1-9][0-9]*$/.test(chainIdParam) ? Number(chainIdParam) : null

  // isAddress also rejects a mixed-case address with a wrong checksum.
  if (!oracleParam || !isAddress(oracleParam) || chainId === null) {
    return (
      <GateMessage
        title="Missing or invalid query params"
        description="The URL needs an oracle address and a numeric chainId, for example /o?chainId=11155111&oracle=0x..."
      />
    )
  }

  return <VerifiedOracle oracleAddress={oracleParam} chainId={chainId} />
}
