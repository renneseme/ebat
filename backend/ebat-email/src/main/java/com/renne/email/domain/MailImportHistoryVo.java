package com.renne.email.domain;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.ToString;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

import java.util.Date;

/**
 * 邮件导入历史记录(tb_mail_import_history)Vo
 *
 * @author LiuYu
 * @date 2024-07-26
 */
@Data
@ToString
@Schema(description = "邮件导入历史记录")
public class MailImportHistoryVo {

    /**
     * 导入历史记录表ID
     */
    @Schema(description = "导入历史记录表ID")
    private String mailImportHistoryId;
    /**
     * 导入名称
     */
    @Schema(description = "导入名称")
    private String name;
    /**
     * 导入编号
     */
    @Schema(description = "导入编号")
    private String code;
    /**
     * 导入文件名称
     */
    @Schema(description = "导入文件名称")
    private String fileName;
    /**
     * 文件大小
     */
    @Schema(description = "文件大小")
    private Integer fileSize;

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
