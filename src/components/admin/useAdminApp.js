import { useEffect, useState } from 'react'
import { api } from '../../api'
import { getErrorMessage } from '../shared/tierUtils'

export function useAdminApp() {

  const [token, setToken] = useState(() => sessionStorage.getItem('MateRank-admin-token') || '')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [tab, setTab] = useState('overview')
  const [submissions, setSubmissions] = useState([])
  const [submissionPagination, setSubmissionPagination] = useState({ page: 1, pageSize: 25, totalItems: 0, totalPages: 0 })
  const [features, setFeatures] = useState([])
  const [rosters, setRosters] = useState([])
  const [rosterDrafts, setRosterDrafts] = useState({ boys: '', girls: '' })
  const [overview, setOverview] = useState(null)
  const [topThreeData, setTopThreeData] = useState(null)
  const [serverStats, setServerStats] = useState(null)
  const [loadingServerStats, setLoadingServerStats] = useState(false)
  const [peopleAnalytics, setPeopleAnalytics] = useState([])
  const [peoplePagination, setPeoplePagination] = useState({ page: 1, pageSize: 25, totalItems: 0, totalPages: 0 })
  const [peopleSearch, setPeopleSearch] = useState('')
  const [peopleSort, setPeopleSort] = useState('ratings')
  const [peopleOrder, setPeopleOrder] = useState('desc')
  const [peopleGender, setPeopleGender] = useState('all')
  const [analyticsFrom, setAnalyticsFrom] = useState('')
  const [analyticsTo, setAnalyticsTo] = useState('')
  const [filterName, setFilterName] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [loadingDashboard, setLoadingDashboard] = useState(true)
  const [loadingPeople, setLoadingPeople] = useState(false)
  const [loadingSubmissions, setLoadingSubmissions] = useState(false)
  const [toast, setToast] = useState('')
  const [selectedSubmissionIds, setSelectedSubmissionIds] = useState([])
  const [submissionDetail, setSubmissionDetail] = useState(null)
  const [submissionEditJson, setSubmissionEditJson] = useState('')
  const [visitors, setVisitors] = useState([])
  const [visitorPagination, setVisitorPagination] = useState({ page: 1, pageSize: 50, totalItems: 0, totalPages: 0 })
  const [loadingVisitors, setLoadingVisitors] = useState(false)

  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(''), 2200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  useEffect(() => {
    if (!token) return
    let active = true
    const jobs = [
      api.getAdminDashboardOverview(token),
      api.getAdminPeopleAnalytics(token, { page: 1, pageSize: 25, sortBy: 'ratings', order: 'desc' }),
      api.getAdminSubmissions(token, { page: 1, pageSize: 25 }),
      api.getAdminFeatures(token),
      api.getAdminRosters(token),
      api.getAdminTopThree(token),
    ]
    Promise.allSettled(jobs).then((results) => {
      if (!active) return
      const failures = results.filter((result) => result.status === 'rejected')
      if (failures.some((result) => result.reason.status === 401)) {
        setToken('')
        sessionStorage.removeItem('MateRank-admin-token')
        return
      }
      const [overviewResult, peopleResult, submissionsResult, featuresResult, rostersResult, topThreeResult] = results
      if (overviewResult.status === 'fulfilled') setOverview(overviewResult.value)
      if (peopleResult.status === 'fulfilled') {
        setPeopleAnalytics(peopleResult.value.items || [])
        setPeoplePagination(peopleResult.value.pagination)
      }
      if (submissionsResult.status === 'fulfilled') {
        setSubmissions(submissionsResult.value.items || [])
        setSubmissionPagination(submissionsResult.value.pagination)
      }
      if (featuresResult.status === 'fulfilled') setFeatures(featuresResult.value || [])
      if (rostersResult.status === 'fulfilled') setRosters(rostersResult.value || [])
      if (topThreeResult.status === 'fulfilled') setTopThreeData(topThreeResult.value)
      if (failures.length) setToast(failures.map((result) => result.reason.message).join(' · '))
      setLoadingDashboard(false)
    })
    return () => { active = false }
  }, [token])

  const login = async (event) => {
    event.preventDefault()
    try {
      const result = await api.adminLogin(email.trim(), password)
      setToken(result.token)
      sessionStorage.setItem('MateRank-admin-token', result.token)
      setPassword('')
    } catch (error) { setToast(error.message) }
  }

  const logout = () => {
    setToken('')
    setServerStats(null)
    sessionStorage.removeItem('MateRank-admin-token')
  }

  const toIso = (value, endOfDay = false) => {
    if (!value) return ''
    const isoValue = value.length === 10
      ? `${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`
      : value
    return new Date(isoValue).toISOString()
  }

  const submissionFilters = (page = 1) => ({
    rankedByName: filterName.trim(),
    from: toIso(from),
    to: toIso(to, true),
    page,
    pageSize: submissionPagination.pageSize,
  })

  const _refreshServerStats = async (event) => {
    event?.preventDefault()
    setLoadingServerStats(true)
    try {
      setServerStats(await api.getAdminServerStats(token))
    } catch (error) {
      setToast(getErrorMessage(error))
    } finally {
      setLoadingServerStats(false)
    }
  }

  const refreshOverview = async (event) => {
    event?.preventDefault()
    try {
      setLoadingDashboard(true)
      setOverview(await api.getAdminDashboardOverview(token, {
        from: toIso(analyticsFrom),
        to: toIso(analyticsTo, true),
      }))
    } catch (error) {
      setToast(getErrorMessage(error))
    } finally {
      setLoadingDashboard(false)
    }

  }

  const loadVisitors = async (page = 1) => {
    setLoadingVisitors(true)
    try {
      const result = await api.getAdminVisitors(token, { page, pageSize: visitorPagination.pageSize })
      setVisitors(result.items || [])
      setVisitorPagination(result.pagination)
    } catch (error) {
      setToast(getErrorMessage(error))
    } finally {
      setLoadingVisitors(false)
    }
  }

  useEffect(() => {
    if (token && tab === 'visitors') void loadVisitors(1)
  }, [token, tab])

  const loadPeople = async (page = 1) => {
    setLoadingPeople(true)
    try {
      const result = await api.getAdminPeopleAnalytics(token, {
        from: toIso(analyticsFrom),
        to: toIso(analyticsTo, true),
        search: peopleSearch.trim(),
        sortBy: peopleSort,
        order: peopleOrder,
        gender: peopleGender,
        page,
        pageSize: peoplePagination.pageSize,
      })
      setPeopleAnalytics(result.items || [])
      setPeoplePagination(result.pagination)
    } catch (error) {
      setToast(getErrorMessage(error))
    } finally {
      setLoadingPeople(false)
    }
  }

  const refreshSubmissions = async (event, page = 1) => {
    event?.preventDefault()
    setLoadingSubmissions(true)
    try {
      const result = await api.getAdminSubmissions(token, submissionFilters(page))
      setSubmissions(result.items || [])
      setSubmissionPagination(result.pagination)
    } catch (error) {
      setToast(getErrorMessage(error))
    } finally {
      setLoadingSubmissions(false)
    }
  }

  const exportSubmissions = async () => {
    try {
      const blob = await api.exportAdminSubmissions(token, {
        rankedByName: filterName.trim(),
        from: toIso(from),
        to: toIso(to, true),
      })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'materank-submissions.csv'
      anchor.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      setToast(error.code === 'EXPORT_TOO_LARGE'
        ? 'Export is too large. Narrow the date or name filters and try again.'
        : getErrorMessage(error))
    }
  }

  const deleteSubmission = async (id) => {
    if (!window.confirm('Delete this submission?')) return
    try {
      await api.deleteSubmission(token, id)
      setToast('Submission deleted')
      await refreshSubmissions(undefined, submissionPagination.page)
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const openSubmissionDetail = async (id) => {
    try {
      const data = await api.getAdminSubmission(token, id)
      setSubmissionDetail(data)
      setSubmissionEditJson(JSON.stringify({
        rankedBy: data.rankedBy,
        assignments: data.assignments,
        status: data.status,
        flagged: data.flagged,
        flagReason: data.flagReason,
      }, null, 2))
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const saveSubmissionEdit = async () => {
    try {
      const update = JSON.parse(submissionEditJson)
      await api.updateAdminSubmission(token, submissionDetail._id, update)
      setSubmissionDetail(null)
      await refreshSubmissions(undefined, submissionPagination.page)
      setToast('Submission updated.')
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const bulkDeleteSubmissions = async () => {
    if (!selectedSubmissionIds.length) return
    try {
      await api.bulkDeleteAdminSubmissions(token, selectedSubmissionIds)
      setSelectedSubmissionIds([])
      await refreshSubmissions(undefined, submissionPagination.page)
      setToast('Selected submissions deleted.')
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const exportSelectedSubmissions = async () => {
    if (!selectedSubmissionIds.length) return
    try {
      const blob = await api.exportSelectedAdminSubmissions(token, selectedSubmissionIds)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'materank-selected-submissions.csv'
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const showDuplicates = async () => {
    try {
      const duplicates = await api.getAdminDuplicateSubmissions(token)
      setToast(`${duplicates.length} duplicate groups found.`)
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const compareRater = async () => {
    const rater = window.prompt('Rater name')
    if (!rater) return
    try {
      const items = await api.compareAdminSubmissions(token, rater)
      setToast(`${items.length} submissions found for ${rater}.`)
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const toggleFeature = async (feature) => {
    try {
      const updated = await api.updateAdminFeature(token, feature.key, !feature.enabled)
      setFeatures((current) => current.some((item) => item.key === updated.key)
        ? current.map((item) => item.key === updated.key ? updated : item)
        : [...current, updated])
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const addPerson = async (group) => {
    const personName = rosterDrafts[group].trim()
    if (!personName) return
    try {
      const person = await api.addRosterPerson(token, group, personName)
      setRosters((current) => current.map((roster) => roster.group === group
        ? { ...roster, people: [...roster.people, person] }
        : roster))
      setRosterDrafts((current) => ({ ...current, [group]: '' }))
      setToast(`${personName} added`)
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const removePerson = async (group, person) => {
    try {
      await api.deleteRosterPerson(token, group, person.id)
      setRosters((current) => current.map((roster) => roster.group === group
        ? { ...roster, people: roster.people.filter((item) => item.id !== person.id) }
        : roster))
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const editPerson = async (group, person, name) => {
    const nextName = name.trim()
    if (!nextName || nextName === person.name) return
    try {
      const updated = await api.updateRosterPerson(token, group, person.id, nextName)
      setRosters((current) => current.map((roster) => roster.group === group
        ? { ...roster, people: roster.people.map((item) => item.id === person.id ? updated : item) }
        : roster))
      setTopThreeData(await api.getAdminTopThree(token))
      setToast(`${person.name} renamed to ${nextName}`)
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const boys = rosters.find((roster) => roster.group === 'boys')?.people || []
  const girls = rosters.find((roster) => roster.group === 'girls')?.people || []
  const publicFeature = features.find((feature) => feature.key === 'materank.public') || {
    key: 'materank.public',
    enabled: false,
    description: 'Control whether the public MateRank app is available.',
  }
  const topThreeFeature = features.find((feature) => feature.key === 'topthree.public') || {
    key: 'topthree.public',
    enabled: false,
    description: 'Show Who Is Your Top Three instead of MateRank on samrat.info.',
  }
  const draftSavingFeature = features.find((feature) => feature.key === 'materank.ranking-draft-saving') || {
    key: 'materank.ranking-draft-saving',
    enabled: false,
    description: 'Allow visitors to save and restore unfinished rankings through the backend.',
  }
  const displayedFeatures = [
    publicFeature,
    topThreeFeature,
    ...features.filter((feature) => feature.key !== publicFeature.key && feature.key !== topThreeFeature.key && feature.key !== draftSavingFeature.key),
    draftSavingFeature,
  ]


  return {
    token,
    setToken,
    email,
    setEmail,
    password,
    setPassword,
    tab,
    setTab,
    submissions,
    submissionPagination,
    features,
    rosters,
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
  }
}
