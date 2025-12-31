import http from './http'

export interface PaginationParams {
  page?: number
  size?: number
  roadId?: string
  areaId?: string
  keyword?: string
  id?: string
}

export const LanternAPI = {
  // 控制器
  getControllers(params: any) {
    return http.get('/lantern/controllers', { params })
  },
  saveController(payload: any) {
    return http.post('/lantern/controllers', payload)
  },
  deleteController(id: string) {
    return http.delete(`/lantern/controllers/${id}`)
  },
  getControllerLogs(id: string, params: PaginationParams) {
    return http.get(`/lantern/controllers/${id}/logs`, { params })
  },

  // 灯杆
  getPoles(params: PaginationParams) {
    return http.get('/lantern/poles', { params })
  },
  savePole(payload: any) {
    return http.post('/lantern/poles', payload)
  },

  // 绑定
  bindPole(payload: { id: string; controller_id: string; pole_id: string }) {
    return http.post('/lantern/bindings', payload)
  },
  unbindPole(controller_id: string, pole_id: string) {
    return http.delete(`/lantern/bindings`, { params: { controller_id, pole_id } })
  },

  // 分组
  getGroups() {
    return http.get('/lantern/groups')
  },
  createGroup(payload: any) {
    return http.post('/lantern/groups', payload)
  },
  updateGroup(id: string, payload: any) {
    return http.put(`/lantern/groups/${id}`, payload)
  },
  deleteGroup(id: string) {
    return http.delete(`/lantern/groups/${id}`)
  },
  getStreetControllers(params?: { roadName?: string }) {
    return http.get('/lantern/groups/street-controllers', { params })
  },
  controlByStreet(payload: { streetName: string; action?: 'on' | 'off'; brightness?: number; color?: string; operator?: string }) {
    return http.post('/lantern/groups/control-by-street', payload)
  },

  // 策略
  getSchedules() {
    return http.get('/lantern/schedules')
  },
  getScheduleRules(id: string) {
    return http.get(`/lantern/schedules/${id}/rules`)
  },

  // 场景
  getScenes() {
    return http.get('/lantern/scenes')
  },

  // 区域/道路
  getAreas() {
    return http.get('/lantern/areas')
  },
  getRoads(params: { areaId?: string; keyword?: string }) {
    return http.get('/lantern/roads', { params })
  },

  // 控制
  control(payload: { ids: string[]; action: 'on' | 'off'; brightness?: number; color?: string; operator?: string }) {
    return http.post('/lantern/control', payload)
  },

  // 计划任务
  createSchedule(payload: any) {
    return http.post('/lantern/schedules', payload)
  },
  updateSchedule(id: string, payload: any) {
    return http.put(`/lantern/schedules/${id}`, payload)
  },
  deleteSchedule(id: string) {
    return http.delete(`/lantern/schedules/${id}`)
  },
  executeSchedule(id: string, payload: { targetGroups: string[]; operator?: string }) {
    return http.post(`/lantern/schedules/${id}/execute`, payload)
  },

  // 真实设备专用接口
  realDeviceControl(payload: { deviceName: string; action: string; operator?: string }) {
    return http.post('/lantern/real-device/control', payload)
  },
  otaUpdate(payload: { deviceName: string; version?: string; operator?: string }) {
    return http.post('/lantern/real-device/ota', payload)
  },
  queryRealDeviceStatus(payload: { deviceName: string; operator?: string }) {
    return http.post('/lantern/real-device/query', payload)
  },
  getDeviceTypes() {
    return http.get('/lantern/device-types')
  },

  // 道路分组定时策略
  getRoadSchedules() {
    return http.get('/lantern/road-schedules')
  },
  createRoadSchedule(payload: any) {
    return http.post('/lantern/road-schedules', payload)
  },
  updateRoadSchedule(id: string, payload: any) {
    return http.put(`/lantern/road-schedules/${id}`, payload)
  },
  deleteRoadSchedule(id: string) {
    return http.delete(`/lantern/road-schedules/${id}`)
  },
  executeRoadSchedule(id: string, payload: { targetRoads: string[]; operator?: string }) {
    return http.post(`/lantern/road-schedules/${id}/execute`, payload)
  },

  // 全局定时设置
  getGlobalTimerSettings() {
    return http.get('/lantern/global-timer-settings')
  },
  updateGlobalTimerSettings(payload: any) {
    return http.put('/lantern/global-timer-settings', payload)
  },
  globalControl(payload: {
    action: 'on' | 'off'
    brightness?: number
    color?: string
    skipRoads?: string[]
    operator?: string
  }) {
    return http.post('/lantern/global-control', payload)
  }
}


export default LanternAPI
