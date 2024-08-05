export default (otherConfig = {}) => {
    return {
        itemStyle: {padding: '15px 20px 0px 0px'},
        formItems: [
            {
                label: '标题',
                field: 'title',
                type: 'input',
            },
            {
                label: '收件人',
                field: 'toEmail',
                type: 'input',
            },
            {
                label: '导入文件名称',
                field: 'fileName',
                type: 'input',
            },
            {
                field: 'status',
                type: 'select',
                label: '发送状态',
                options: [],
            },

        ],
        colLayout: {
            xl: 5,
            lg: 5,
            md: 6,
            sm: 12,
            xs: 24,
        },
    }
}
