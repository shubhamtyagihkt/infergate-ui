export function EmptyState({ incognito }: { incognito?: boolean }) {
  return (
    <div className="m-auto px-6 text-center">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        {incognito ? 'You are incognito' : 'What can I help with?'}
      </h1>
      <p className="mt-2 text-muted">
        {incognito
          ? 'This chat is not saved. It is gone when you leave it or close the tab.'
          : 'Ask a question, or describe a picture to make.'}
      </p>
    </div>
  )
}
