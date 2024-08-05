export default (otherConfig = {}) => {
    return {
        itemStyle: {padding: '15px 20px 0px 0px'},
        formItems: [
            {
                label: '导入编号',
                field: 'code',
                type: 'input',
            },
            {
                label: '导入名称',
                field: 'name',
                type: 'input',
            },
        ],
        colLayout: {
            xl: 4,
            lg: 4,
            md: 6,
            sm: 12,
            xs: 24,
        },
    }
}
