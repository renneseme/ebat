package com.renne.email.domain;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;
import lombok.ToString;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

import java.util.Date;

/**
 * 发件人邮箱配置(tb_mail_sender_config)实体类
 *
 * @author LiuYu
 * @date 2024-07-26
 */
@Data
@ToString
public class MailSenderConfig {

    /**
     * 发件人邮箱配置ID
     */
    private String mailSenderConfigId;
    /**
     * SMTP服务器域名
     */
    private String host;
    /**
     * SMTP服务端口
     */
    private Integer port;
    /**
     * 协议
     */
    private String protocol;
    /**
     * 用户名
     */
    private String username;
    /**
     * 邮箱
     */
    private String email;
    /**
     * 授权码
     */
    private String authorizationCode;
    /**
     * 是否启用（0禁用 1启用）
     */
    private String enable;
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
