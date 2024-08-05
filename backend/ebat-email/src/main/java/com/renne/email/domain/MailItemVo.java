package com.renne.email.domain;

import java.util.Date;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.ToString;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 邮件明细(tb_mail_item)Vo
 *
 * @author LiuYu
 * @date 2024-07-26
 */
@Data
@ToString
public class MailItemVo {

    /**
     * 邮件明细表ID
     */
    @Schema(description = "邮件明细表ID")
    private String mailItemId;
    /**
     * 导入历史记录表ID
     */
    @Schema(description = "导入历史记录表ID")
    private String mailImportHistoryId;
    /**
     * 标题
     */
    @Schema(description = "标题")
    private String title;
    /**
     * 收件人
     */
    @Schema(description = "收件人")
    private String toEmail;
    /**
     * 抄送人
     */
    @Schema(description = "抄送人")
    private String copyEmail;
    /**
     * 发件人
     */
    @Schema(description = "发件人")
    private String sendEmail;
    /**
     * 附件地址
     */
    @Schema(description = "附件地址")
    private String filePath;
    /**
     * 最后发送时间
     */
    @Schema(description = "最后发送时间")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date lastSendTime;
    /**
     * 发送次数
     */
    @Schema(description = "发送次数")
    private Integer sendNumber;
    /**
     * 发送状态（0失败 1成功 2待发送）
     */
    @Schema(description = "发送状态（0失败 1成功 2待发送）")
    private String status;
    /**
     * 邮件内容
     */
    @Schema(description = "邮件内容")
    private String content;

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

}
