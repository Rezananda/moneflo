import { useReport } from '../context/ReportContext'
import DashboardView from '../components/dashboard/DashboardView'

export default function Dashboard() {
  const { transactions } = useReport()

  return (
    <div className="max-w-7xl mx-auto">
      <DashboardView transactions={transactions} showSignUpPrompt={true} />
    </div>
  )
}
