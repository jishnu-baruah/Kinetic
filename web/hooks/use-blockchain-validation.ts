import { useState, useEffect } from 'react'
import { validateDataset } from '@/lib/blockchain-sync'

interface BlockchainValidationResult {
    isValidating: boolean
    exists: boolean | null
    error: string | null
}

export function useBlockchainValidation(tokenId: string | null | undefined) {
    const [result, setResult] = useState<BlockchainValidationResult>({
        isValidating: false,
        exists: null,
        error: null
    })

    useEffect(() => {
        if (!tokenId) {
            setResult({ isValidating: false, exists: null, error: null })
            return
        }

        let isCancelled = false

        const validateToken = async () => {
            setResult(prev => ({ ...prev, isValidating: true, error: null }))

            try {
                const validation = await validateDataset(tokenId)

                if (!isCancelled) {
                    setResult({
                        isValidating: false,
                        exists: validation.exists,
                        error: validation.error || null
                    })
                }
            } catch (error) {
                if (!isCancelled) {
                    setResult({
                        isValidating: false,
                        exists: false,
                        error: error instanceof Error ? error.message : 'Validation failed'
                    })
                }
            }
        }

        validateToken()

        return () => {
            isCancelled = true
        }
    }, [tokenId])

    return result
}