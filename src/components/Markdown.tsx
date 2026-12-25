import { isValidElement, memo } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { CodeBlock } from './CodeBlock'

// Model output is untrusted. react-markdown renders no raw HTML and drops
// dangerous URL schemes; images are shown as links so that nothing is fetched
// from an address the model chose without the reader asking for it.
const components: Components = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow">
      {children}
    </a>
  ),
  img: ({ src, alt }) => (
    <a href={typeof src === 'string' ? src : undefined} target="_blank" rel="noopener noreferrer nofollow">
      {alt || 'image link'}
    </a>
  ),
  pre: ({ children }) => {
    const code = isValidElement<{ className?: string }>(children) ? children.props.className : ''
    return <CodeBlock language={code?.replace('language-', '') ?? ''}>{children}</CodeBlock>
  },
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table>{children}</table>
    </div>
  ),
}

export const Markdown = memo(function Markdown({ text }: { text: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  )
})
