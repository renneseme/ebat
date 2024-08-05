package com.renne.email.mapper;

import java.util.List;

import com.renne.email.domain.MailItem;
import com.renne.email.domain.MailItemVo;
import com.renne.email.domain.MailItemQuery;

/**
 * 邮件明细Mapper接口
 *
 * @author LiuYu
 * @date 2024-07-26
 */
public interface MailItemMapper {
    /**
     * 查询邮件明细
     *
     * @param mailItemId 邮件明细ID
     * @return 邮件明细
     */
    public MailItemVo selectMailItemVoById(String mailItemId);

    /**
     * 查询邮件明细列表
     *
     * @param query 邮件明细查询参数
     * @return 邮件明细集合
     */
    public List<MailItemVo> selectMailItemVoList(MailItemQuery query);

    /**
     * 新增邮件明细
     *
     * @param mailItem 邮件明细
     * @return 结果
     */
    public int insertMailItem(MailItem mailItem);

    /**
     * 修改邮件明细
     *
     * @param mailItem 邮件明细
     * @return 结果
     */
    public int updateMailItem(MailItem mailItem);

    /**
     * 删除邮件明细
     *
     * @param mailItemId 邮件明细ID
     * @return 结果
     */
    public int deleteMailItemById(String mailItemId);

    /**
     * 删除邮件明细
     *
     * @param mailImportHistoryId 邮件导入历史ID
     * @return 结果
     */
    public int deleteMailItemByMailImportHistoryId(String mailImportHistoryId);

    /**
     * 批量删除邮件明细
     *
     * @param mailItemIds 需要删除的数据ID
     * @return 结果
     */
    public int deleteMailItemByIds(String[] mailItemIds);

}
