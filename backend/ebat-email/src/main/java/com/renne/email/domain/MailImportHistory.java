package com.renne.email.domain;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;
import lombok.ToString;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

import java.util.Date;

/**
 * 邮件导入历史记录(tb_mail_import_history)实体类
 *
 * @author LiuYu
 * @date 2024-07-26
 */
@Data
@ToString(callSuper = true)
public class MailImportHistory {

    /**
     * 导入历史记录表ID
     */
    private String mailImportHistoryId;
    /**
     * 导入名称
     */
    private String name;
    /**
     * 导入编号
     */
    private String code;
    /**
     * 导入文件名称
     */
    private String fileName;
    /**
     * 文件大小
     */
    private Integer fileSize;
    /**
     * 删除标志（0代表存在 2代表删除）
     */
    private String delFlag;
    /**
     * 部门ID
     */
    private Long deptId;
    /**
     * 创建者ID
     */
    private Long createById;
    /**
     * 创建者
     */
    private String createBy;
    /**
     * 创建时间
     */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date createTime;
    /**
     * 更新者
     */
    private String updateBy;
    /**
     * 更新时间
     */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date updateTime;
    /**
     * 备注
     */
    private String remark;

}
