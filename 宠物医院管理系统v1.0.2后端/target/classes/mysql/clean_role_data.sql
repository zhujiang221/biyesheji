/*
 * 角色管理功能清理脚本
 * 
 * 说明：
 * 1. 此脚本用于清理角色管理和角色分配功能相关的数据
 * 2. 表结构保留，仅清理数据（因为后端代码保留）
 * 3. 执行前请备份数据库
 * 
 * 注意：
 * - role 表：保留表结构，可选择清理除系统必需角色外的数据
 * - user_role 表：保留表结构，清理所有用户角色关联数据
 * - role_page 表：保留表结构，清理所有角色页面关联数据
 */

SET FOREIGN_KEY_CHECKS = 0;

-- 清理用户角色关联表数据（保留表结构）
-- 注意：这会删除所有用户与角色的关联关系
TRUNCATE TABLE `user_role`;

-- 清理角色页面关联表数据（保留表结构）
-- 注意：这会删除所有角色与页面的关联关系
TRUNCATE TABLE `role_page`;

-- 可选：清理角色表数据（保留表结构）
-- 如果确定不需要角色管理功能，可以执行以下语句
-- 注意：这会删除所有角色数据，包括系统默认角色
-- TRUNCATE TABLE `role`;

-- 如果只想清理非系统必需的角色，可以执行以下语句（根据实际情况调整）
-- DELETE FROM `role` WHERE `role_id` NOT IN (1, 2, 3);
-- 注意：role_id 1=超级管理员, 2=普通用户, 3=医生

SET FOREIGN_KEY_CHECKS = 1;

-- 查看清理后的数据
-- SELECT COUNT(*) as role_count FROM `role`;
-- SELECT COUNT(*) as user_role_count FROM `user_role`;
-- SELECT COUNT(*) as role_page_count FROM `role_page`;

