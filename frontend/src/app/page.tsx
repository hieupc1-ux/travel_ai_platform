import { redirect } from 'next/navigation'

/**
 * Root route — redirect to /home
 */
export default function RootPage() {
  redirect('/home')
}
