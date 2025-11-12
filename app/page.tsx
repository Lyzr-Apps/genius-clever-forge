'use client'

import { useState, useEffect } from 'react'
import { Mail, Loader2, RefreshCw, ExternalLink, CheckCircle2, AlertCircle, Info, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Alert, AlertDescription } from '@/components/ui/alert'

interface Email {
  id: string
  sender_name: string
  sender_email: string
  subject: string
  summary: string
  priority_level: 'urgent' | 'important' | 'normal'
  priority_badge: string
  timestamp: string
  action_items: string[]
  has_attachments: boolean
}

interface DigestResponse {
  success: boolean
  response?: {
    result?: {
      digest_generated: boolean
      total_emails: number
      emails: Email[]
    }
  }
  raw_response?: string
}

function getPriorityColor(level: string): string {
  switch (level) {
    case 'urgent':
      return 'bg-red-100 text-red-800 border-red-300'
    case 'important':
      return 'bg-yellow-100 text-yellow-800 border-yellow-300'
    default:
      return 'bg-blue-100 text-blue-800 border-blue-300'
  }
}

function getPriorityIcon(level: string) {
  switch (level) {
    case 'urgent':
      return <AlertCircle className="w-4 h-4" />
    case 'important':
      return <Zap className="w-4 h-4" />
    default:
      return <Info className="w-4 h-4" />
  }
}

function formatTime(timestamp: string): string {
  try {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const hours = Math.floor(diff / 3600000)
    const minutes = Math.floor(diff / 60000)

    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    return date.toLocaleDateString()
  } catch {
    return timestamp
  }
}

function EmailCard({ email }: { email: Email }) {
  return (
    <Card className="border-gray-200 hover:border-blue-300 transition-colors duration-200">
      <CardContent className="p-6">
        <div className="flex gap-4">
          <div className="flex-shrink-0 pt-1">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border ${getPriorityColor(email.priority_level)}`}
            >
              {getPriorityIcon(email.priority_level)}
              <span className="text-xs font-semibold capitalize">
                {email.priority_level}
              </span>
            </div>
          </div>

          <div className="flex-grow min-w-0">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-grow">
                <h3 className="font-bold text-gray-900 text-base mb-1 line-clamp-2">
                  {email.subject}
                </h3>
                <p className="text-sm text-gray-600 mb-3">
                  From: <span className="font-semibold text-gray-900">{email.sender_name}</span>
                </p>
              </div>
              {email.has_attachments && (
                <div className="flex-shrink-0">
                  <div className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">
                    Has attachment
                  </div>
                </div>
              )}
            </div>

            <p className="text-sm text-gray-700 mb-4 leading-relaxed">
              {email.summary}
            </p>

            <div className="mb-4">
              <p className="text-xs font-semibold text-gray-900 mb-2">Action Items:</p>
              <ul className="space-y-1">
                {email.action_items.map((item, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-xs text-gray-700">
                    <CheckCircle2 className="w-3 h-3 text-blue-500 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">{formatTime(email.timestamp)}</span>
              <a
                href={`mailto:${email.sender_email}`}
                className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 hover:underline transition-colors"
              >
                Reply to sender
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function EmptyState() {
  return (
    <div className="text-center py-12">
      <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
        <Mail className="w-8 h-8 text-gray-400" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">No Digest Generated Yet</h3>
      <p className="text-gray-600 text-sm">
        Click "Generate Digest" to fetch your top 5 emails and see a concise summary of what requires your attention.
      </p>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-4">
      {[1, 2, 3, 4, 5].map((i) => (
        <Card key={i} className="border-gray-200">
          <CardContent className="p-6">
            <div className="flex gap-4">
              <div className="flex-shrink-0">
                <Skeleton className="w-20 h-6 rounded-full" />
              </div>
              <div className="flex-grow">
                <Skeleton className="h-5 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2 mb-4" />
                <Skeleton className="h-16 w-full mb-4" />
                <div className="space-y-2 mb-4">
                  <Skeleton className="h-4 w-1/4" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
                <Skeleton className="h-4 w-1/4" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export default function HomePage() {
  const [emails, setEmails] = useState<Email[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [digestGenerated, setDigestGenerated] = useState(false)

  async function generateDigest() {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: 'Generate email digest with top 5 priority emails from Gmail',
          agent_id: '6914392ba5a175bfe7ee7523'
        })
      })

      const data: DigestResponse = await response.json()

      if (data.success && data.response?.result) {
        const result = data.response.result
        setEmails(result.emails || [])
        setDigestGenerated(result.digest_generated)
      } else {
        setError('Failed to generate digest. Please try again.')
        setEmails([])
      }
    } catch (err) {
      setError('An error occurred while fetching emails. Please check your connection and try again.')
      setEmails([])
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center justify-center w-10 h-10 bg-blue-100 rounded-lg">
                <Mail className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Email Digest</h1>
                <p className="text-xs text-gray-500 mt-0.5">Assistant</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600">
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {new Date().toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Error Alert */}
        {error && (
          <Alert className="mb-6 border-red-300 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              {error}
              <Button
                variant="link"
                size="sm"
                onClick={generateDigest}
                className="ml-3 p-0 h-auto text-red-600 hover:text-red-700"
              >
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Action Button */}
        <div className="mb-8">
          <Button
            onClick={generateDigest}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-6 text-lg rounded-lg transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Fetching your emails...
              </>
            ) : (
              <>
                <Mail className="w-5 h-5 mr-2" />
                Generate Digest
              </>
            )}
          </Button>
        </div>

        {/* Content */}
        {loading ? (
          <LoadingState />
        ) : digestGenerated && emails.length > 0 ? (
          <>
            <div className="mb-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Your Top 5 Emails
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">
                    {emails.length} email{emails.length !== 1 ? 's' : ''} summarized for quick review
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 mb-8">
              {emails.map((email) => (
                <EmailCard key={email.id} email={email} />
              ))}
            </div>

            <div className="text-center">
              <Button
                onClick={generateDigest}
                disabled={loading}
                variant="outline"
                className="border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Generate New Digest
              </Button>
            </div>
          </>
        ) : (
          <EmptyState />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-gray-100 border-t border-gray-200 mt-12">
        <div className="max-w-4xl mx-auto px-6 py-6 text-center">
          <p className="text-sm text-gray-600">
            Email Digest Assistant helps you stay on top of your important communications
          </p>
        </div>
      </footer>
    </div>
  )
}
