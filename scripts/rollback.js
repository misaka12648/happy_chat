// 只允许按发布回执中的备份 ID 恢复前端。
require('./deploy')('rollback', process.argv[2]);
