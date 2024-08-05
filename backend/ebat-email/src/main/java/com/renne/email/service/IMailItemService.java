package com.renne.email.service;

import java.util.List;

import com.renne.email.domain.MailItemQuery;
import com.renne.email.domain.MailItemVo;

/**
 * 邮件明细Service接口
 *
 * @author LiuYu
 * @date 2024-07-26
 */
public interface IMailItemService {
    /**
     * 查询邮件明细
     *
     * @param mailItemId 邮件明细ID
     * @return 邮件明细
     */
    public MailItemVo getMailItemVoById(String mailItemId);

    /**
     * 查询邮件明细列表
     *
     * @param query 邮件明细查询参数
     * @return 邮件明细集合
     */
    public List<MailItemVo> getMailItemVoList(MailItemQuery query);

    /**
     * 新增邮件明细
     *
     * @param mailItemVo 邮件明细Vo
     * @return 结果
     */
    public int saveMailItemVo(MailItemVo mailItemVo);

    /**
     * 修改邮件明细
     *
     * @param mailItemVo 邮件明细Vo
     * @return 结果
     */
    public int updateMailItemVo(MailItemVo mailItemVo);

    /**
     * 批量删除邮件明细
     *
     * @param ids 需要删除的数据ID
     * @return 结果
     */
    public int deleteMailItemByIds(String ids);

    /**
     * 删除邮件明细信息
     *
     * @param mailItemId 邮件明细ID
     * @return 结果
     */
    public int deleteMailItemById(String mailItemId);

    /**
     * 批量邮件发送
     *
     * @param list 邮件明细
     */
    public void sendEmailByMailItem(List<MailItemVo> list);

    /**
     * 批量邮件发送
     *
     * @param mailItemIds 邮件明细IDs
     */
    public void sendEmailByMailItemIds(String mailItemIds);

}
