import { useAdminApp } from '../useAdminApp'
import { OperationsCenterUI } from '../OperationsCenterUI/OperationsCenterUI'
import { AdminLogin } from '../AdminLogin/AdminLogin'
import { AdminSidebar } from '../AdminSidebar/AdminSidebar'
import { OverviewView } from '../OverviewView/OverviewView'
import { PeopleView } from '../PeopleView/PeopleView'
import { ServerStatsView } from '../ServerStatsView/ServerStatsView'
import { SubmissionsView } from '../SubmissionsView/SubmissionsView'
import { RostersView } from '../RostersView/RostersView'
import { FeatureFlagsView } from '../FeatureFlagsView/FeatureFlagsView'
import { SubmissionModal } from '../SubmissionModal/SubmissionModal'
import { VisitorsView } from '../VisitorsView/VisitorsView'
import { LogsView } from '../LogsView/LogsView'
import { TopThreeView } from '../TopThreeView/TopThreeView'
import './AdminApp.css'

export function AdminApp() {
  const {
    token,
    email,
    setEmail,
    password,
    setPassword,
    tab,
    setTab,
    submissions,
    submissionPagination,
    features,
    rosterDrafts,
    setRosterDrafts,
    overview,
    topThreeData,
    serverStats,
    loadingServerStats,
    peopleAnalytics,
    peoplePagination,
    peopleSearch,
    setPeopleSearch,
    peopleSort,
    setPeopleSort,
    peopleOrder,
    setPeopleOrder,
    peopleGender,
    setPeopleGender,
    analyticsFrom,
    setAnalyticsFrom,
    analyticsTo,
    setAnalyticsTo,
    filterName,
    setFilterName,
    from,
    setFrom,
    to,
    setTo,
    loadingDashboard,
    loadingPeople,
    loadingSubmissions,
    toast,
    setToast,
    selectedSubmissionIds,
    setSelectedSubmissionIds,
    submissionDetail,
    setSubmissionDetail,
    submissionEditJson,
    setSubmissionEditJson,
    login,
    logout,
    _refreshServerStats,
    refreshOverview,
    loadPeople,
    refreshSubmissions,
    exportSubmissions,
    deleteSubmission,
    openSubmissionDetail,
    saveSubmissionEdit,
    bulkDeleteSubmissions,
    exportSelectedSubmissions,
    showDuplicates,
    compareRater,
    toggleFeature,
    addPerson,
    removePerson,
    editPerson,
    boys,
    girls,
    publicFeature,
    displayedFeatures,
    visitors,
    visitorPagination,
    loadingVisitors,
    loadVisitors,
  } = useAdminApp()

  if (!token) {
    return <AdminLogin email={email} password={password} toast={toast} setEmail={setEmail} setPassword={setPassword} login={login} />
  }

  return (
    <main className="admin-app">
      <AdminSidebar tab={tab} setTab={setTab} serverStats={serverStats} refreshServerStats={_refreshServerStats} logout={logout} />
      <div className="admin-main">
        {tab === 'overview' && <OverviewView overview={overview} publicFeature={publicFeature} analyticsFrom={analyticsFrom} analyticsTo={analyticsTo} loadingDashboard={loadingDashboard} boys={boys} girls={girls} submissions={submissions} features={features} setAnalyticsFrom={setAnalyticsFrom} setAnalyticsTo={setAnalyticsTo} refreshOverview={refreshOverview} loadPeople={loadPeople} toggleFeature={toggleFeature} setTab={setTab} />}
        {tab === 'top three' && <TopThreeView data={topThreeData} />}
        {tab === 'people' && <PeopleView peopleAnalytics={peopleAnalytics} peoplePagination={peoplePagination} peopleSearch={peopleSearch} peopleSort={peopleSort} peopleOrder={peopleOrder} peopleGender={peopleGender} loadingPeople={loadingPeople} setPeopleSearch={setPeopleSearch} setPeopleSort={setPeopleSort} setPeopleOrder={setPeopleOrder} setPeopleGender={setPeopleGender} loadPeople={loadPeople} />}
        {tab === 'server stats' && <ServerStatsView serverStats={serverStats} loadingServerStats={loadingServerStats} refreshServerStats={_refreshServerStats} />}
        {tab === 'submissions' && <SubmissionsView submissions={submissions} submissionPagination={submissionPagination} selectedSubmissionIds={selectedSubmissionIds} filterName={filterName} from={from} to={to} loadingSubmissions={loadingSubmissions} setFilterName={setFilterName} setFrom={setFrom} setTo={setTo} setSelectedSubmissionIds={setSelectedSubmissionIds} refreshSubmissions={refreshSubmissions} showDuplicates={showDuplicates} compareRater={compareRater} bulkDeleteSubmissions={bulkDeleteSubmissions} exportSelectedSubmissions={exportSelectedSubmissions} exportSubmissions={exportSubmissions} openSubmissionDetail={openSubmissionDetail} deleteSubmission={deleteSubmission} />}
        {tab === 'visitors' && <VisitorsView visitors={visitors} pagination={visitorPagination} loading={loadingVisitors} loadVisitors={loadVisitors} />}
        {tab === 'rosters' && <RostersView boys={boys} girls={girls} rosterDrafts={rosterDrafts} setRosterDrafts={setRosterDrafts} addPerson={addPerson} removePerson={removePerson} editPerson={editPerson} />}
        {tab === 'features' && <FeatureFlagsView features={features} displayedFeatures={displayedFeatures} toggleFeature={toggleFeature} />}
        {tab === 'operations' && <OperationsCenterUI token={token} setToast={setToast} />}
        {tab === 'logs' && <LogsView token={token} setToast={setToast} />}
      </div>
      <SubmissionModal detail={submissionDetail} editJson={submissionEditJson} setEditJson={setSubmissionEditJson} saveEdit={saveSubmissionEdit} close={() => setSubmissionDetail(null)} />
      <div className={`toast${toast ? ' show' : ''}`}>{toast}</div>
    </main>
  )

}

