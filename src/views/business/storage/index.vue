<template>
  <div class="app-container">
    <el-form ref="queryRef" :model="queryParams" :inline="true" v-show="showSearch">
      <el-form-item label="配置名称" prop="configName">
        <el-input v-model="queryParams.configName" placeholder="请输入配置名称" clearable style="width: 220px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="存储类型" prop="storageType">
        <el-select v-model="queryParams.storageType" placeholder="请选择" clearable style="width: 180px">
          <el-option label="本地" value="local" />
          <el-option label="AWS S3" value="aws" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['storage:config:add']">新增</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate()" v-hasPermi="['storage:config:edit']">修改</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete()" v-hasPermi="['storage:config:remove']">删除</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="configList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="ID" align="center" prop="configId" width="80" />
      <el-table-column label="配置名称" align="center" prop="configName" min-width="150" />
      <el-table-column label="类型" align="center" width="100">
        <template #default="scope">
          <el-tag :type="scope.row.storageType === 'aws' ? 'warning' : 'success'">
            {{ scope.row.storageType === 'aws' ? 'AWS S3' : '本地' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="默认" align="center" width="90">
        <template #default="scope">
          <el-tag :type="scope.row.isDefault === '1' ? 'success' : 'info'">
            {{ scope.row.isDefault === '1' ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" width="90">
        <template #default="scope">
          <el-tag :type="scope.row.status === '0' ? 'success' : 'info'">
            {{ scope.row.status === '0' ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="路径规则" align="center" prop="pathPrefix" min-width="150" />
      <el-table-column label="更新时间" align="center" prop="updateTime" width="170">
        <template #default="scope">
          <span>{{ parseTime(scope.row.updateTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="280" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['storage:config:edit']">修改</el-button>
          <el-button link type="primary" @click="handleSetDefault(scope.row)" v-hasPermi="['storage:config:edit']">设为默认</el-button>
          <el-button link type="danger" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['storage:config:remove']">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total > 0"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />

    <el-card class="mt16" shadow="never">
      <template #header>
        <span>上传测试（使用当前默认配置）</span>
      </template>
      <el-upload
        class="upload-demo"
        drag
        :headers="uploadHeaders"
        :action="uploadUrl"
        :data="{ bizType: 'member/avatar' }"
        :on-success="handleUploadSuccess"
        :on-error="handleUploadError"
        v-hasPermi="['storage:file:upload']"
      >
        <div class="el-upload__text">拖拽文件到此或 <em>点击上传</em></div>
      </el-upload>
      <div v-if="uploadResult" class="mt12">
        <el-alert type="success" show-icon :closable="false">
          <template #title>
            上传成功：<a :href="uploadResult.url" target="_blank">{{ uploadResult.url }}</a>
          </template>
        </el-alert>
      </div>
    </el-card>

    <el-card class="mt16" shadow="never">
      <template #header>
        <span>最近上传记录</span>
      </template>
      <el-table :data="fileList" v-loading="fileLoading">
        <el-table-column label="ID" prop="fileId" width="90" />
        <el-table-column label="业务类型" prop="bizType" width="130" />
        <el-table-column label="原文件名" prop="originalName" min-width="180" show-overflow-tooltip />
        <el-table-column label="存储类型" prop="storageType" width="100" />
        <el-table-column label="大小(KB)" width="110">
          <template #default="scope">{{ (scope.row.fileSize / 1024).toFixed(2) }}</template>
        </el-table-column>
        <el-table-column label="上传时间" prop="createTime" width="170">
          <template #default="scope">
            <span>{{ parseTime(scope.row.createTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="链接" width="120">
          <template #default="scope">
            <el-link :href="scope.row.fileUrl" target="_blank" type="primary">查看</el-link>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog :title="title" v-model="open" width="760px" append-to-body>
      <el-form ref="configRef" :model="form" :rules="rules" label-width="110px">
        <el-row>
          <el-col :span="12">
            <el-form-item label="配置名称" prop="configName">
              <el-input v-model="form.configName" placeholder="请输入配置名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="存储类型" prop="storageType">
              <el-radio-group v-model="form.storageType">
                <el-radio value="local">本地</el-radio>
                <el-radio value="aws">AWS S3</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态" prop="status">
              <el-radio-group v-model="form.status">
                <el-radio value="0">启用</el-radio>
                <el-radio value="1">禁用</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="默认配置" prop="isDefault">
              <el-radio-group v-model="form.isDefault">
                <el-radio value="1">是</el-radio>
                <el-radio value="0">否</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>

          <el-col :span="24">
            <el-form-item label="路径规则" prop="pathPrefix">
              <el-input v-model="form.pathPrefix" placeholder="例如 member/avatar" />
            </el-form-item>
          </el-col>

          <template v-if="form.storageType === 'local'">
            <el-col :span="24">
              <el-form-item label="本地路径" prop="localPath">
                <el-input v-model="form.localPath" placeholder="相对于 ruoyi.profile，例如 upload" />
              </el-form-item>
            </el-col>
          </template>

          <template v-else>
            <el-col :span="12">
              <el-form-item label="Region" prop="awsRegion">
                <el-input v-model="form.awsRegion" placeholder="ap-northeast-1" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="Bucket" prop="awsBucket">
                <el-input v-model="form.awsBucket" placeholder="bucket-name" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="AccessKey" prop="awsAccessKey">
                <el-input v-model="form.awsAccessKey" placeholder="AKIA..." />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="SecretKey" prop="awsSecretKey">
                <el-input v-model="form.awsSecretKey" type="password" show-password placeholder="请输入 SecretKey" />
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="Endpoint" prop="awsEndpoint">
                <el-input v-model="form.awsEndpoint" placeholder="可选，例如 https://s3.ap-northeast-1.amazonaws.com" />
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="访问域名" prop="domain">
                <el-input v-model="form.domain" placeholder="可选，优先用于拼接文件URL" />
              </el-form-item>
            </el-col>
          </template>

          <el-col :span="24">
            <el-form-item label="备注" prop="remark">
              <el-input v-model="form.remark" type="textarea" placeholder="请输入备注" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="submitForm">确 定</el-button>
          <el-button @click="cancel">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="StorageConfig">
import { getToken } from '@/utils/auth'
import {
  addStorageConfig,
  delStorageConfig,
  getStorageConfig,
  listStorageConfig,
  listStorageFiles,
  setDefaultStorageConfig,
  updateStorageConfig
} from '@/api/business/storage'

const { proxy } = getCurrentInstance()

const loading = ref(false)
const showSearch = ref(true)
const total = ref(0)
const configList = ref([])
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const open = ref(false)
const title = ref('')

const fileLoading = ref(false)
const fileList = ref([])
const uploadResult = ref(null)

const uploadUrl = import.meta.env.VITE_APP_BASE_API + '/business/storage/file/upload'
const uploadHeaders = { Authorization: 'Bearer ' + getToken() }

const data = reactive({
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    configName: undefined,
    storageType: undefined
  },
  form: {},
  rules: {
    configName: [{ required: true, message: '配置名称不能为空', trigger: 'blur' }],
    storageType: [{ required: true, message: '请选择存储类型', trigger: 'change' }],
    pathPrefix: [{ required: true, message: '路径规则不能为空', trigger: 'blur' }]
  }
})

const { queryParams, form, rules } = toRefs(data)

function getList() {
  loading.value = true
  listStorageConfig(queryParams.value).then((response) => {
    configList.value = response.rows
    total.value = response.total
    loading.value = false
  })
}

function getFileList() {
  fileLoading.value = true
  listStorageFiles({ pageNum: 1, pageSize: 8 }).then((res) => {
    fileList.value = res.rows
    fileLoading.value = false
  })
}

function reset() {
  form.value = {
    configId: undefined,
    configName: '',
    storageType: 'local',
    status: '0',
    isDefault: '0',
    localPath: 'upload',
    pathPrefix: 'common',
    awsRegion: '',
    awsBucket: '',
    awsEndpoint: '',
    awsAccessKey: '',
    awsSecretKey: '',
    domain: '',
    remark: ''
  }
  proxy.resetForm('configRef')
}

function handleQuery() {
  queryParams.value.pageNum = 1
  getList()
}

function resetQuery() {
  proxy.resetForm('queryRef')
  handleQuery()
}

function handleSelectionChange(selection) {
  ids.value = selection.map((item) => item.configId)
  single.value = selection.length !== 1
  multiple.value = !selection.length
}

function handleAdd() {
  reset()
  open.value = true
  title.value = '新增存储配置'
}

function handleUpdate(row) {
  reset()
  const configId = row?.configId || ids.value[0]
  getStorageConfig(configId).then((response) => {
    form.value = response.data
    open.value = true
    title.value = '修改存储配置'
  })
}

function handleSetDefault(row) {
  proxy.$modal.confirm(`确认将【${row.configName}】设置为默认配置吗？`).then(() => {
    return setDefaultStorageConfig(row.configId)
  }).then(() => {
    proxy.$modal.msgSuccess('设置成功')
    getList()
  }).catch(() => {})
}

function submitForm() {
  proxy.$refs.configRef.validate((valid) => {
    if (!valid) {
      return
    }
    const req = form.value.configId ? updateStorageConfig(form.value) : addStorageConfig(form.value)
    req.then(() => {
      proxy.$modal.msgSuccess(form.value.configId ? '修改成功' : '新增成功')
      open.value = false
      getList()
    })
  })
}

function handleDelete(row) {
  const configIds = row?.configId ? row.configId : ids.value.join(',')
  proxy.$modal.confirm('确认删除存储配置编号为"' + configIds + '"的数据项吗？').then(() => {
    return delStorageConfig(configIds)
  }).then(() => {
    proxy.$modal.msgSuccess('删除成功')
    getList()
  }).catch(() => {})
}

function cancel() {
  open.value = false
  reset()
}

function handleUploadSuccess(res) {
  if (res.code !== 200) {
    proxy.$modal.msgError(res.msg || '上传失败')
    return
  }
  uploadResult.value = res
  proxy.$modal.msgSuccess('上传成功')
  getFileList()
}

function handleUploadError() {
  proxy.$modal.msgError('上传失败')
}

getList()
getFileList()
</script>

<style scoped>
.mt16 {
  margin-top: 16px;
}
.mt12 {
  margin-top: 12px;
}
</style>
