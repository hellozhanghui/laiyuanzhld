import bcrypt from 'bcryptjs'
import sqlite3 from 'sqlite3'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'

// 数据库路径
const __filename = new URL(import.meta.url).pathname
const __dirname = path.dirname(__filename)
const dbPath = path.join(__dirname, 'server', 'data', 'laiyuanzhld.db')

// 创建数据库连接
const db = new sqlite3.Database(dbPath)

// 默认权限配置
const defaultPermissions = [
  // 仪表板权限
  { name: '仪表板查看', code: 'dashboard:view', module: 'dashboard', description: '查看仪表板数据' },

  // 迎宾灯笼权限
  { name: '灯笼查看', code: 'lantern:view', module: 'lantern', description: '查看迎宾灯笼' },
  { name: '灯笼控制', code: 'lantern:control', module: 'lantern', description: '控制迎宾灯笼开关和亮度' },
  { name: '灯笼设备管理', code: 'lantern:devices', module: 'lantern', description: '管理灯笼设备' },
  { name: '灯笼分组管理', code: 'lantern:group', module: 'lantern', description: '管理灯笼分组' },
  { name: '灯笼定时策略', code: 'lantern:schedule', module: 'lantern', description: '管理灯笼定时策略' },

  // MQTT权限
  { name: 'MQTT分析', code: 'mqtt:analysis', module: 'mqtt', description: '查看MQTT数据分析' },

  // 资产管理权限
  { name: '资产查看', code: 'asset:view', module: 'assets', description: '查看资产管理' },
  { name: '资产清单', code: 'asset:list', module: 'assets', description: '查看资产清单' },
  { name: '资产档案', code: 'asset:archive', module: 'assets', description: '查看资产档案' },
  { name: '资产统计', code: 'asset:statistics', module: 'assets', description: '查看资产统计' },

  // 告警管理权限
  { name: '告警查看', code: 'alarm:view', module: 'alarms', description: '查看告警管理' },
  { name: '漏电告警', code: 'alarm:leakage', module: 'alarms', description: '查看漏电告警' },
  { name: '倾斜告警', code: 'alarm:tilt', module: 'alarms', description: '查看倾斜告警' },
  { name: '全部告警', code: 'alarm:all', module: 'alarms', description: '查看全部告警' },
  { name: '告警确认', code: 'alarm:ack', module: 'alarms', description: '确认告警' },

  // GIS地图权限
  { name: 'GIS地图查看', code: 'gis:view', module: 'gis', description: '查看GIS地图' },

  // 分布式系统权限
  { name: '分布式授时', code: 'distributed:time', module: 'distributed', description: '管理分布式授时' },
  { name: '分布式照度', code: 'distributed:light', module: 'distributed', description: '管理分布式照度' },

  // 工单管理权限
  { name: '工单查看', code: 'workorder:view', module: 'workorders', description: '查看工单管理' },
  { name: '工单列表', code: 'workorder:list', module: 'workorders', description: '查看工单列表' },
  { name: '工单详情', code: 'workorder:detail', module: 'workorders', description: '查看工单详情' },
  { name: '工单统计', code: 'workorder:statistics', module: 'workorders', description: '查看工单统计' },
  { name: '工单创建', code: 'workorder:create', module: 'workorders', description: '创建工单' },
  { name: '工单编辑', code: 'workorder:edit', module: 'workorders', description: '编辑工单' },
  { name: '工单删除', code: 'workorder:delete', module: 'workorders', description: '删除工单' },

  // 数据可视化权限
  { name: '数据可视化', code: 'visualization:view', module: 'visualization', description: '查看数据可视化' },

  // 系统管理权限
  { name: '系统管理查看', code: 'admin:view', module: 'admin', description: '查看系统管理' },
  { name: '用户管理', code: 'admin:user', module: 'admin', description: '管理系统用户' },
  { name: '角色管理', code: 'admin:role', module: 'admin', description: '管理系统角色' },
  { name: '权限管理', code: 'admin:permission', module: 'admin', description: '管理系统权限' },
  { name: '组织管理', code: 'admin:org', module: 'admin', description: '管理系统组织' },
  { name: '数据字典管理', code: 'admin:dict', module: 'admin', description: '管理系统数据字典' },
  { name: '操作日志查看', code: 'admin:log', module: 'admin', description: '查看系统操作日志' },
  { name: '第三方数据管理', code: 'admin:thirdparty', module: 'admin', description: '管理第三方数据' },
  { name: '数据库管理', code: 'admin:database', module: 'admin', description: '管理数据库' },
  { name: '系统全部权限', code: 'admin:all', module: 'admin', description: '拥有系统所有权限' }
]

// 默认角色配置
const defaultRoles = [
  {
    name: '超级管理员',
    code: 'super_admin',
    description: '系统超级管理员，拥有所有权限'
  },
  {
    name: '系统管理员',
    code: 'admin',
    description: '系统管理员，拥有大部分管理权限'
  },
  {
    name: '操作员',
    code: 'operator',
    description: '系统操作员，拥有基本操作权限'
  },
  {
    name: '普通用户',
    code: 'user',
    description: '普通用户，拥有查看权限'
  }
]

async function initPermissions() {
  try {
    console.log('开始初始化权限数据...')

    // 清空现有权限数据
    await new Promise((resolve, reject) => {
      db.run('DELETE FROM role_permissions', (err) => {
        if (err) reject(err)
        else resolve(null)
      })
    })

    await new Promise((resolve, reject) => {
      db.run('DELETE FROM permissions', (err) => {
        if (err) reject(err)
        else resolve(null)
      })
    })

    await new Promise((resolve, reject) => {
      db.run('DELETE FROM roles', (err) => {
        if (err) reject(err)
        else resolve(null)
      })
    })

    // 插入默认权限
    console.log('插入默认权限...')
    for (const permission of defaultPermissions) {
      const permissionId = uuidv4()
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT INTO permissions (id, name, code, description, module, status, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            permissionId,
            permission.name,
            permission.code,
            permission.description,
            permission.module,
            'active',
            new Date().toISOString(),
            new Date().toISOString()
          ],
          (err) => {
            if (err) reject(err)
            else resolve(null)
          }
        )
      })
    }

    // 插入默认角色
    console.log('插入默认角色...')
    const roleIds = {}
    for (const role of defaultRoles) {
      const roleId = uuidv4()
      roleIds[role.code] = roleId
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT INTO roles (id, name, code, description, status, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            roleId,
            role.name,
            role.code,
            role.description,
            'active',
            new Date().toISOString(),
            new Date().toISOString()
          ],
          (err) => {
            if (err) reject(err)
            else resolve(null)
          }
        )
      })
    }

    // 为超级管理员分配所有权限
    console.log('为超级管理员分配权限...')
    const allPermissionIds = await new Promise((resolve, reject) => {
      db.all('SELECT id FROM permissions', (err, rows) => {
        if (err) reject(err)
        else resolve(rows.map(row => row.id))
      })
    })

    for (const permissionId of allPermissionIds) {
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
           VALUES (?, ?, ?, ?)`,
          [
            uuidv4(),
            roleIds.super_admin,
            permissionId,
            new Date().toISOString()
          ],
          (err) => {
            if (err) reject(err)
            else resolve(null)
          }
        )
      })
    }

    // 为系统管理员分配管理权限
    console.log('为系统管理员分配权限...')
    const adminPermissionCodes = [
      'dashboard:view',
      'lantern:view', 'lantern:control', 'lantern:devices', 'lantern:group', 'lantern:schedule',
      'mqtt:analysis',
      'asset:view', 'asset:list', 'asset:archive', 'asset:statistics',
      'alarm:view', 'alarm:leakage', 'alarm:tilt', 'alarm:all', 'alarm:ack',
      'gis:view',
      'distributed:time', 'distributed:light',
      'workorder:view', 'workorder:list', 'workorder:detail', 'workorder:statistics',
      'visualization:view',
      'admin:view', 'admin:user', 'admin:role', 'admin:permission', 'admin:org', 'admin:dict', 'admin:log', 'admin:thirdparty', 'admin:database'
    ]

    for (const permissionCode of adminPermissionCodes) {
      const permissionId = await new Promise((resolve, reject) => {
        db.get('SELECT id FROM permissions WHERE code = ?', [permissionCode], (err, row) => {
          if (err) reject(err)
          else resolve(row ? row.id : null)
        })
      })

      if (permissionId) {
        await new Promise((resolve, reject) => {
          db.run(
            `INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
             VALUES (?, ?, ?, ?)`,
            [
              uuidv4(),
              roleIds.admin,
              permissionId,
              new Date().toISOString()
            ],
            (err) => {
              if (err) reject(err)
              else resolve(null)
            }
          )
        })
      }
    }

    // 为操作员分配基本权限
    console.log('为操作员分配权限...')
    const operatorPermissionCodes = [
      'dashboard:view',
      'lantern:view', 'lantern:control',
      'asset:view', 'asset:list',
      'alarm:view', 'alarm:leakage', 'alarm:tilt', 'alarm:all', 'alarm:ack',
      'gis:view',
      'workorder:view', 'workorder:list', 'workorder:detail'
    ]

    for (const permissionCode of operatorPermissionCodes) {
      const permissionId = await new Promise((resolve, reject) => {
        db.get('SELECT id FROM permissions WHERE code = ?', [permissionCode], (err, row) => {
          if (err) reject(err)
          else resolve(row ? row.id : null)
        })
      })

      if (permissionId) {
        await new Promise((resolve, reject) => {
          db.run(
            `INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
             VALUES (?, ?, ?, ?)`,
            [
              uuidv4(),
              roleIds.operator,
              permissionId,
              new Date().toISOString()
            ],
            (err) => {
              if (err) reject(err)
              else resolve(null)
            }
          )
        })
      }
    }

    // 为普通用户分配查看权限
    console.log('为普通用户分配权限...')
    const userPermissionCodes = [
      'dashboard:view',
      'lantern:view',
      'asset:view', 'asset:list',
      'alarm:view', 'alarm:leakage', 'alarm:tilt', 'alarm:all',
      'gis:view',
      'workorder:view', 'workorder:list'
    ]

    for (const permissionCode of userPermissionCodes) {
      const permissionId = await new Promise((resolve, reject) => {
        db.get('SELECT id FROM permissions WHERE code = ?', [permissionCode], (err, row) => {
          if (err) reject(err)
          else resolve(row ? row.id : null)
        })
      })

      if (permissionId) {
        await new Promise((resolve, reject) => {
          db.run(
            `INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
             VALUES (?, ?, ?, ?)`,
            [
              uuidv4(),
              roleIds.user,
              permissionId,
              new Date().toISOString()
            ],
            (err) => {
              if (err) reject(err)
              else resolve(null)
            }
          )
        })
      }
    }

    // 为admin用户分配超级管理员角色
    console.log('为admin用户分配超级管理员角色...')
    const adminUserId = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM users WHERE username = ?', ['admin'], (err, row) => {
        if (err) reject(err)
        else resolve(row ? row.id : null)
      })
    })

    if (adminUserId) {
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT OR REPLACE INTO user_roles (id, userId, roleId, createdAt)
           VALUES (?, ?, ?, ?)`,
          [
            uuidv4(),
            adminUserId,
            roleIds.super_admin,
            new Date().toISOString()
          ],
          (err) => {
            if (err) reject(err)
            else resolve(null)
          }
        )
      })
    }

    console.log('✅ 权限数据初始化完成！')
    console.log(`- 创建了 ${defaultPermissions.length} 个权限`)
    console.log(`- 创建了 ${defaultRoles.length} 个角色`)
    console.log('- 为各角色分配了相应权限')
    console.log('- 为admin用户分配了超级管理员角色')

  } catch (error) {
    console.error('权限数据初始化失败:', error)
  } finally {
    db.close((err) => {
      if (err) {
        console.error('关闭数据库连接失败:', err)
      } else {
        console.log('数据库连接已关闭')
      }
    })
  }
}

initPermissions()
