export default (otherConfig = {}) => {
    return {
        itemStyle: {padding: '15px 20px 0px 0px'},
        formItems: [
            {
                label: '用户名',
                field: 'username',
                type: 'input',
            },
            {
                label: '邮箱',
                field: 'email',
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
