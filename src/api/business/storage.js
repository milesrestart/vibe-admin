import request from '@/utils/request'
import { parseStrEmpty } from '@/utils/ruoyi'

export function listStorageConfig(query) {
  return request({
    url: '/business/storage/config/list',
    method: 'get',
    params: query
  })
}

export function getStorageConfig(configId) {
  return request({
    url: '/business/storage/config/' + parseStrEmpty(configId),
    method: 'get'
  })
}

export function addStorageConfig(data) {
  return request({
    url: '/business/storage/config',
    method: 'post',
    data
  })
}

export function updateStorageConfig(data) {
  return request({
    url: '/business/storage/config',
    method: 'put',
    data
  })
}

export function setDefaultStorageConfig(configId) {
  return request({
    url: '/business/storage/config/' + configId + '/default',
    method: 'put'
  })
}

export function delStorageConfig(configId) {
  return request({
    url: '/business/storage/config/' + configId,
    method: 'delete'
  })
}

export function listStorageFiles(query) {
  return request({
    url: '/business/storage/file/list',
    method: 'get',
    params: query
  })
}
