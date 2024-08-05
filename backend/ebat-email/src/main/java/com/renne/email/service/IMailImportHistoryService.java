package com.renne.email.service;

import java.io.IOException;
import java.util.List;
import java.util.Map;

import com.renne.email.domain.MailImportHistoryQuery;
import com.renne.email.domain.MailImportHistoryVo;
import org.springframework.web.multipart.MultipartFile;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

/**
 * 邮件导入历史记录Service接口
 *
 * @author LiuYu
 * @date 2024-07-26
 */
public interface IMailImportHistoryService {
    /**
     * 查询邮件导入历史记录
     *
     * @param mailImportHistoryId 邮件导入历史记录ID
     * @return 邮件导入历史记录
     */
    public MailImportHistoryVo getMailImportHistoryVoById(String mailImportHistoryId);

    /**
     * 查询邮件导入历史记录列表
     *
     * @param query 邮件导入历史记录查询参数
     * @return 邮件导入历史记录集合
     */
    public List<MailImportHistoryVo> getMailImportHistoryVoList(MailImportHistoryQuery query);

    /**
     * 新增邮件导入历史记录
     *
     * @param mailImportHistoryVo 邮件导入历史记录Vo
     * @return 结果
     */
    public int saveMailImportHistoryVo(MailImportHistoryVo mailImportHistoryVo);

    /**
     * 修改邮件导入历史记录
     *
     * @param mailImportHistoryVo 邮件导入历史记录Vo
     * @return 结果
     */
    public int updateMailImportHistoryVo(MailImportHistoryVo mailImportHistoryVo);

    /**
     * 批量删除邮件导入历史记录
     *
     * @param ids 需要删除的数据ID
     * @return 结果
     */
    public int deleteMailImportHistoryByIds(String ids);

    /**
     * 删除邮件导入历史记录信息
     *
     * @param mailImportHistoryId 邮件导入历史记录ID
     * @return 结果
     */
    public int deleteMailImportHistoryById(String mailImportHistoryId);

    /**
     * 删除邮件导入历史记录信息
     *
     * @param mailImportHistoryId 邮件导入历史记录ID
     * @return 结果
     */
    public int deleteMailImportHistoryByIds(String[] mailImportHistoryId);


    /**
     * 导入邮件历史记录
     *
     * @param file 邮件导入文件
     * @return 导入结果
     */
    Map<String, Object> importMailHistory(MultipartFile file) throws IOException;

    /**
     * 发送邮件
     *
     * @param mailImportHistoryId 邮件导入历史记录ID
     */
    void sendMailByImportHistoryId(String mailImportHistoryId);

    /**
     * 发送邮件
     *
     * @param mailImportHistoryId 邮件导入历史记录ID
     */
    void sendMailByImportHistoryIds(String[] mailImportHistoryId);

    /**
     * 导入邮件模板
     */
    void importTemplate(HttpServletRequest request, HttpServletResponse response) throws IOException;
}
