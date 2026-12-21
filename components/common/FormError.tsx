/** What went wrong with a whole form, announced when it appears. */
export function FormError({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-md bg-red-950/60 p-3 text-sm text-red-200">
      {message}
    </p>
  )
}
