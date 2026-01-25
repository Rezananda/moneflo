import { useReport } from '../context/ReportContext'
import AnonymousDashboardView from '../components/dashboard/AnonymousDashboardView'

export default function Dashboard() {
  const { transactions } = useReport()

  return (
    <div className="max-w-7xl mx-auto">
      <AnonymousDashboardView transactions={transactions} />
    </div>
  )
}
