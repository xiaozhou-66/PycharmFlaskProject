const citySpots = {
    "石家庄":[{"name":"正定古城","type":"历史文化"},{"name":"西柏坡","type":"红色旅游"},{"name":"赵州桥","type":"历史遗迹"},{"name":"苍岩山","type":"自然风光"}],
    "承德":[{"name":"避暑山庄","type":"历史遗迹"},{"name":"外八庙","type":"历史文化"},{"name":"木兰围场","type":"自然风光"},{"name":"磬锤峰","type":"自然风光"}],
    "秦皇岛":[{"name":"山海关","type":"历史遗迹"},{"name":"北戴河","type":"滨海度假"},{"name":"老龙头","type":"历史遗迹"},{"name":"鸽子窝公园","type":"自然风光"}],
    "唐山":[{"name":"清东陵","type":"历史文化"},{"name":"南湖公园","type":"城市公园"},{"name":"抗震纪念馆","type":"文化场馆"},{"name":"滦州古城","type":"历史文化"}],
    "保定":[{"name":"白石山","type":"自然风光"},{"name":"野三坡","type":"自然风光"},{"name":"白洋淀","type":"湿地生态"},{"name":"清西陵","type":"历史文化"}],
    "张家口":[{"name":"崇礼滑雪场","type":"冰雪运动"},{"name":"草原天路","type":"自然风光"},{"name":"大境门","type":"历史遗迹"},{"name":"暖泉古镇","type":"历史文化"}],
    "邯郸":[{"name":"娲皇宫","type":"历史文化"},{"name":"广府古城","type":"历史遗迹"},{"name":"京娘湖","type":"自然风光"},{"name":"丛台公园","type":"城市公园"}],
    "廊坊":[{"name":"天下第一城","type":"主题乐园"},{"name":"廊坊博物馆","type":"文化场馆"},{"name":"自然公园","type":"城市公园"}],
    "邢台":[{"name":"大峡谷","type":"自然风光"},{"name":"崆山白云洞","type":"自然风光"},{"name":"前南峪","type":"红色旅游"}],
    "沧州":[{"name":"吴桥杂技大世界","type":"文化景观"},{"name":"铁狮子","type":"历史遗迹"},{"name":"南大港湿地","type":"湿地生态"}],
    "衡水":[{"name":"衡水湖","type":"湿地生态"},{"name":"武强年画博物馆","type":"文化场馆"},{"name":"宝云寺","type":"历史遗迹"}]
};

const spotTypeColors = {
    "历史文化":"#ff6b35","红色旅游":"#ff4757","历史遗迹":"#a855f7","自然风光":"#00ff88",
    "滨海度假":"#00d4ff","城市公园":"#00d4ff","文化场馆":"#a855f7","湿地生态":"#00ff88",
    "冰雪运动":"#00d4ff","主题乐园":"#ff6b35","文化景观":"#ff6b35"
};

let mapChart = null;
let modalChart = null;
let sideTrendChart = null;
let allData = {};
let allCharts = [];
let globalData = null;
let currentYear = '2018';
let currentMapMetric = 'visitors';
let currentSelectedCity = null;
let hebeiGeoJson = null;

function animateNumber(eleId, target, duration) {
    duration = duration || 1000;
    const el = document.getElementById(eleId);
    if (!el) return;
    const start = performance.now();
    function step(now) {
        const p = Math.min((now - start) / duration, 1);
        const cur = Math.pow(p, 0.5) * target;
        el.textContent = target >= 10000 ? cur.toFixed(2) : target >= 1000 ? cur.toFixed(1) : cur.toFixed(2);
        if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

function getCityYearData(city, data) {
    const cd = data.city_domestic;
    const yrs = ['2008','2009','2010','2011','2012','2013','2014','2015','2016','2017','2018'];
    const v = [], r = [];
    yrs.forEach(function(y) {
        var vv = null, rr = null;
        Object.keys(cd).forEach(function(k) {
            if (k.startsWith(y + '_' + city) && !k.includes('含')) {
                if (cd[k]['接待人次_万人次'] != null) vv = cd[k]['接待人次_万人次'];
                if (cd[k]['创收_亿元'] != null) rr = cd[k]['创收_亿元'];
            }
        });
        v.push(vv); r.push(rr);
    });
    return { years: yrs, visitors: v, revenue: r };
}

function getTop10Countries(data, year) {
    year = year || '2018';
    var bc = data.by_country, c = {};
    Object.keys(bc).forEach(function(k) {
        if (!k.startsWith(year + '_')) return;
        var n = k.replace(year + '_', '');
        if (n.includes('小计') || n.includes('合计') || n.includes('总计') || n === '外国人' || n === '台湾同胞' || n === '香港同胞' || n === '澳门同胞') return;
        c[n] = bc[k];
    });
    return Object.entries(c).sort(function(a, b) { return b[1]['人次'] - a[1]['人次']; }).slice(0, 10);
}

function onYearChange(year) {
    currentYear = year;
    document.getElementById('year-select').value = year;
    if (!globalData) return;
    updateChartTitles(year);
    renderCoreMetrics(globalData, year);
    renderCityRank(globalData, year);
    renderMap(globalData, year);
    renderTop10Countries(globalData, year);
    renderAvgSpending(globalData, year);
    renderOverseasPie(globalData, year);
}

function updateChartTitles(year) {
    document.querySelector('#city-rank-chart').parentElement.querySelector('.card-title').textContent = '\u5404\u5e02\u56fd\u5185\u6e38\u5ba2\u6392\u540d (' + year + ')';
    document.querySelector('#top-countries-chart').parentElement.querySelector('.card-title').textContent = '\u5165\u5883\u5ba2\u6e90\u56fd\u6392\u540d (' + year + ')';
    document.querySelector('#map-chart').closest('.panel-card').querySelector('.map-title-row span').textContent = '\u6cb3\u5317\u7701\u65c5\u6e38\u70ed\u529b\u56fe (' + year + ')';
    document.querySelector('#avg-spending-chart').parentElement.querySelector('.card-title').textContent = '\u5404\u5e02\u4eba\u5747\u82b1\u8d39\u5bf9\u6bd4 (' + year + ')';
    document.querySelector('#overseas-pie-chart').parentElement.querySelector('.card-title').textContent = '\u6d77\u5916\u6e38\u5ba2\u6784\u6210 (' + year + ')';
}

function renderCoreMetrics(data, year) {
    year = year || '2018';
    var yd = data.yearly_overview[year];
    if (!yd) return;
    var trendText = yd['国内创收同比增长_pct'];
    document.querySelectorAll('.metric-card .metric-trend').forEach(function(el) {
        el.className = 'metric-trend' + (trendText >= 0 ? ' up' : ' down');
        el.textContent = (trendText >= 0 ? '↑ ' : '↓ ') + Math.abs(trendText) + '%';
    });
    animateNumber('total-revenue', yd['旅游总收入_亿元']);
    animateNumber('domestic-visitors', yd['国内游客_万人次'] / 10000);
    animateNumber('inbound-visitors', yd['入境游客_万人次']);
    animateNumber('growth-rate', yd['国内创收同比增长_pct']);
}

function renderCityRank(data, year) {
    year = year || '2018';
    var cd = data.city_domestic, cities = {};
    Object.keys(cd).forEach(function(k) {
        if (!k.startsWith(year + '_') || k.includes('合计') || k.includes('含') || k.includes('总计') || k.includes('全省') || k.includes('河北省')) return;
        var n = k.replace(year + '_', '').replace('市', '');
        if (!n || n === '辛集' || n === '定州') return;
        cities[n] = cd[k]['接待人次_万人次'];
    });
    var sorted = Object.entries(cities).sort(function(a, b) { return b[1] - a[1]; });
    var maxVal = Math.max.apply(null, sorted.map(function(e) { return e[1]; }));
    var dom = document.getElementById('city-rank-chart');
    if (!dom) return;
    var chart = echarts.getInstanceByDom(dom);
    if (!chart) { chart = echarts.init(dom); allCharts.push(chart); }
    chart.setOption({
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: '{b}: {c}万人次' },
        grid: { left: '3%', right: '26%', bottom: '4%', top: '4%', containLabel: true },
        yAxis: { type: 'category', inverse: true, data: sorted.map(function(e) { return e[0]; }), axisLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.3)' } }, axisLabel: { color: '#ffffff', fontSize: 12, width: 52, overflow: 'truncate' }, axisTick: { show: false } },
        xAxis: { type: 'value', max: Math.ceil(maxVal * 1.18), axisLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.3)' } }, axisLabel: { show: false }, splitLine: { show: false }, name: '' },
        series: [{
            type: 'bar', data: sorted.map(function(e) { return { value: e[1], label: { show: true, position: 'right', color: '#00ff88', fontSize: 10, formatter: function(p) { return p.value.toFixed(1) + '万人次'; } } }; }), barWidth: '48%',
            itemStyle: { borderRadius: [0, 4, 4, 0], color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [{ offset: 0, color: '#00d4ff' }, { offset: 1, color: '#00ff88' }]) }
        }]
    }, true);
}

function renderAvgSpending(data, year) {
    year = year || '2012';
    var cd = data.city_domestic, c = {};
    var found = false;
    Object.keys(cd).forEach(function(k) {
        if (!k.startsWith(year + '_') || k.includes('总计') || k.includes('合计')) return;
        var n = k.replace(year + '_', '').replace('市', '');
        if (!n || n === '辛集' || n === '定州') return;
        var s = cd[k]['人均花费_元'];
        if (s != null) { c[n] = s; found = true; }
    });
    var dom = document.getElementById('avg-spending-chart');
    if (!dom) return;
    var chart = echarts.getInstanceByDom(dom);
    if (!chart) { chart = echarts.init(dom); allCharts.push(chart); }
    if (!found) {
        chart.setOption({
            title: { text: year + '年无人均花费数据', left: 'center', top: 'center', textStyle: { color: '#a0aec0', fontSize: 13, fontWeight: 'normal' } },
            angleAxis: { show: false }, radiusAxis: { show: false }, polar: {}, series: []
        }, true);
        return;
    }
    var sorted = Object.entries(c).sort(function(a, b) { return a[1] - b[1]; });
    var names = sorted.map(function(e) { return e[0]; });
    var vals = sorted.map(function(e) { return e[1]; });
    chart.setOption({
        title: { show: false },
        tooltip: { trigger: 'item', formatter: '{b}: {c}元/人次' },
        angleAxis: { type: 'category', data: names, axisLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.2)' } }, axisLabel: { color: '#ffffff', fontSize: 12 } },
        radiusAxis: { type: 'value', axisLine: { show: false }, axisLabel: { color: '#ffffff', fontSize: 11 }, splitLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.08)' } } },
        polar: { center: ['50%', '50%'] },
        series: [{
            type: 'bar', coordinateSystem: 'polar', data: vals.map(function(v) {
                var color = v >= 800 ? '#ff6b35' : v >= 650 ? '#00ff88' : '#00d4ff';
                return { value: v, itemStyle: { color: color, borderRadius: [2, 2, 0, 0] } };
            }), barWidth: '60%', label: { show: false }
        }]
    }, true);
}

function renderGrowthTrend(data) {
    var yo = data.yearly_overview, yrs = Object.keys(yo).sort();
    var dg = yrs.map(function(y) { return yo[y]['国内创收同比增长_pct']; });
    var ig = yrs.map(function(y) { return yo[y]['入境同比增长_pct']; });
    var dom = document.getElementById('growth-trend-chart');
    if (!dom) return;
    var chart = echarts.getInstanceByDom(dom);
    if (!chart) { chart = echarts.init(dom); allCharts.push(chart); }
    chart.setOption({
        tooltip: { trigger: 'axis', formatter: function(ps) { var r = ps[0].axisValue + '<br/>'; ps.forEach(function(p) { r += p.marker + p.seriesName + ': ' + p.value + '%<br/>'; }); return r; } },
        legend: { data: ['国内创收同比增长', '入境同比增长'], textStyle: { color: '#ffffff' }, top: '0%', right: '2%' },
        grid: { left: '8%', right: '8%', bottom: '3%', top: '15%', containLabel: true },
        xAxis: { type: 'category', data: yrs, axisLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.3)' } }, axisLabel: { color: '#ffffff', fontSize: 11 }, axisTick: { alignWithLabel: true } },
        yAxis: { type: 'value', name: '增长率(%)', nameTextStyle: { color: '#00ff88', fontSize: 12 }, axisLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.3)' } }, axisLabel: { color: '#ffffff', fontSize: 11 }, splitLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.1)' } } },
        series: [
            { name: '国内创收同比增长', type: 'line', data: dg.map(function(v) {
                var isPeak = v === 35.77;
                var isTrough = v === -3.81;
                return {
                    value: v,
                    symbol: (isTrough || isPeak) ? 'pin' : 'circle',
                    symbolSize: (isTrough || isPeak) ? 12 : 6,
                    itemStyle: { color: isTrough ? '#ff4757' : isPeak ? '#00ff88' : '#00d4ff' },
                    label: {
                        show: isTrough || isPeak,
                        position: isTrough ? 'bottom' : 'top',
                        color: isTrough ? '#ff4757' : '#00ff88',
                        fontSize: 11,
                        fontWeight: 'bold',
                        formatter: isTrough ? '低谷' : (isPeak ? '高峰' : '')
                    }
                };
            }), smooth: true, lineStyle: { color: '#00d4ff', width: 2 }, areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(0, 212, 255, 0.3)' }, { offset: 1, color: 'rgba(0, 212, 255, 0.05)' }]) } },
            { name: '入境同比增长', type: 'line', data: ig, smooth: true, lineStyle: { color: '#ff6b35', width: 2 }, itemStyle: { color: '#ff6b35' }, areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(255, 107, 53, 0.3)' }, { offset: 1, color: 'rgba(255, 107, 53, 0.05)' }]) } }
        ]
    }, true);
}

function renderTop10Countries(data, year) {
    year = year || '2018';
    var all = getTop10Countries(data, year);
    var dom = document.getElementById('top-countries-chart');
    if (!dom) return;
    var chart = echarts.getInstanceByDom(dom);
    if (!chart) { chart = echarts.init(dom); allCharts.push(chart); }
    if (all.length === 0) {
        chart.setOption({
            title: { text: year + '年无客源国数据', left: 'center', top: 'center', textStyle: { color: '#a0aec0', fontSize: 13, fontWeight: 'normal' } },
            series: []
        }, true);
        return;
    }
    var pieColors = ['#5470c6','#91cc75','#fac858','#ee6666','#73c0de','#3ba272','#fc8452','#9a60b4','#ea7ccc','#59ad6b'];
    var pieData = all.map(function(e, i) {
        return { value: e[1]['人次'], name: e[0], itemStyle: { color: pieColors[i % pieColors.length] } };
    });
    chart.setOption({
        title: { show: false },
        color: pieColors,
        tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(10,25,47,0.9)',
            borderColor: '#00d4ff',
            borderWidth: 1,
            textStyle: { color: '#fff', fontSize: 12 },
            formatter: function(p) {
                var rate = '-';
                for (var i = 0; i < all.length; i++) {
                    if (all[i][0] === p.name && all[i][1]['增长率_pct'] != null) {
                        rate = all[i][1]['增长率_pct'] + '%';
                        break;
                    }
                }
                return '<div style="font-weight:bold;margin-bottom:4px;color:#00d4ff">' + p.name + '</div>' +
                       '人次: <span style="color:#FFD700;font-weight:bold">' + p.value.toLocaleString() + '</span><br/>' +
                       '占比: <span style="color:#FFD700">' + p.percent.toFixed(1) + '%</span><br/>' +
                       '增长率: ' + rate;
            }
        },
        series: [{
            name: '客源国',
            type: 'pie',
            radius: ['10%', '60%'],
            center: ['50%', '50%'],
            roseType: 'area',
            minAngle: 3,
            avoidLabelOverlap: true,
            itemStyle: {
                borderRadius: 5,
                borderColor: 'rgba(10,25,62,0.9)',
                borderWidth: 2
            },
            label: {
                show: true,
                color: '#e0e8ff',
                fontSize: 11,
                formatter: function(p) {
                    return p.name + '\n' + p.percent.toFixed(1) + '%';
                },
                minMargin: 2
            },
            labelLine: {
                show: true,
                length: 14,
                length2: 12,
                smooth: 0.3,
                lineStyle: { color: 'rgba(255,255,255,0.35)', width: 1 }
            },
            emphasis: {
                label: { show: true, fontSize: 13, fontWeight: 'bold', color: '#fff' },
                itemStyle: { shadowBlur: 15, shadowColor: 'rgba(0,212,255,0.5)' }
            },
            data: pieData
        }]
    }, true);
}

function renderOverseasPie(data, year) {
    year = year || '2013';
    var ot = data.overseas_tourists, d = {};
    var targets = ['外国人','台湾同胞','香港同胞','澳门同胞'];
    Object.keys(ot).forEach(function(k) {
        if (!k.startsWith(year + '_')) return;
        var c = k.replace(year + '_', '').replace(/\s/g, '');
        for (var i = 0; i < targets.length; i++) {
            if (c === targets[i] || c.indexOf(targets[i]) !== -1) {
                d[targets[i]] = ot[k]['人次'];
                break;
            }
        }
    });
    var hasValidData = targets.some(function(t) { return d[t] && d[t] > 0; });
    if (!hasValidData) {
        var bc = data.by_country;
        Object.keys(bc).forEach(function(k) {
            if (!k.startsWith(year + '_')) return;
            var c = k.replace(year + '_', '').replace(/\s/g, '');
            for (var i = 0; i < targets.length; i++) {
                if (c === targets[i] || c.indexOf(targets[i]) !== -1) {
                    d[targets[i]] = bc[k]['人次'];
                    break;
                }
            }
        });
    }
    var dom = document.getElementById('overseas-pie-chart');
    if (!dom) return;
    var chart = echarts.getInstanceByDom(dom);
    if (!chart) { chart = echarts.init(dom); allCharts.push(chart); }
    var hasData = Object.keys(d).length > 0 && Object.values(d).some(function(v) { return v > 0; });
    if (!hasData) {
        chart.setOption({
            title: { text: year + '年无海外游客构成数据', left: 'center', top: 'center', textStyle: { color: '#a0aec0', fontSize: 13, fontWeight: 'normal' } },
            legend: { show: false }, series: []
        }, true);
        return;
    }
    var total = Object.values(d).reduce(function(a, b) { return a + b; }, 0);
    var totalText = (total / 10000).toFixed(2) + '万人次';
    chart.setOption({
        title: [
            { text: year + '年总人次', left: 'center', top: '38%', textStyle: { color: 'rgba(255,255,255,0.6)', fontSize: 11, fontWeight: 'normal' } },
            { text: totalText, left: 'center', top: '46%', textStyle: { color: '#00ff88', fontSize: 13, fontWeight: 'bold' } }
        ],
        tooltip: { trigger: 'item', formatter: '{b}: {c}人次 ({d}%)' },
        legend: { orient: 'horizontal', bottom: '0%', textStyle: { color: '#ffffff', fontSize: 12 }, itemGap: 12 },
        series: [{
            type: 'pie', radius: ['42%', '65%'], center: ['50%', '48%'], avoidLabelOverlap: true,
            selectedMode: 'single', selectedOffset: 8,
            itemStyle: { borderRadius: 4, borderColor: '#0a192f', borderWidth: 2 },
            label: {
                show: true,
                color: '#ffffff',
                fontSize: 11,
                fontWeight: 'bold',
                formatter: function(p) { return p.name + '\n' + p.value.toLocaleString() + '人次\n' + p.percent.toFixed(1) + '%'; }
            },
            labelLine: { show: true, lineStyle: { color: 'rgba(255,255,255,0.3)' } },
            emphasis: { label: { show: true, fontSize: 13, fontWeight: 'bold', color: '#ffffff' }, itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.3)' } },
            data: [
                { value: d['外国人'] || 0, name: '外国人', itemStyle: { color: '#00d4ff' } },
                { value: d['台湾同胞'] || 0, name: '台湾同胞', itemStyle: { color: '#00ff88' } },
                { value: d['香港同胞'] || 0, name: '香港同胞', itemStyle: { color: '#ff6b35' } },
                { value: d['澳门同胞'] || 0, name: '澳门同胞', itemStyle: { color: '#a855f7' } }
            ]
        }]
    }, true);
}

function renderTotalTrend(data) {
    var yo = data.yearly_overview, yrs = Object.keys(yo).sort();
    var rev = yrs.map(function(y) { return yo[y]['旅游总收入_亿元']; });
    var vis = yrs.map(function(y) { return yo[y]['国内游客_万人次']; });
    var dom = document.getElementById('total-trend-chart');
    if (!dom) return;
    var chart = echarts.getInstanceByDom(dom);
    if (!chart) { chart = echarts.init(dom); allCharts.push(chart); }
    chart.setOption({
        tooltip: { trigger: 'axis', axisPointer: { type: 'cross', crossStyle: { color: '#999' } }, formatter: function(ps) { var r = ps[0].axisValue + '<br/>'; ps.forEach(function(p) { var u = p.seriesName === '旅游总收入' ? '亿元' : '万人次'; r += p.marker + p.seriesName + ': ' + p.value + u + '<br/>'; }); return r; } },
        legend: { show: false },
        grid: { left: '10%', right: '12%', bottom: '18%', top: '18%', containLabel: true },
        xAxis: { type: 'category', data: yrs, axisLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.3)' } }, axisLabel: { color: '#ffffff', fontSize: 11, interval: 0, rotate: 0, margin: 10 }, axisTick: { alignWithLabel: true } },
        yAxis: [
            { type: 'value', name: '旅游总收入(亿元)', nameLocation: 'middle', nameGap: 48, position: 'left', nameTextStyle: { color: '#00ff88', fontSize: 12, align: 'center' }, axisLine: { lineStyle: { color: '#00ff88' } }, axisLabel: { color: '#00ff88', fontSize: 11, margin: 8 }, splitLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.1)' } } },
            { type: 'value', name: '国内游客(万人次)', nameLocation: 'middle', nameGap: 52, position: 'right', nameTextStyle: { color: '#00d4ff', fontSize: 12, align: 'center' }, axisLine: { lineStyle: { color: '#00d4ff' } }, axisLabel: { color: '#00d4ff', fontSize: 11, margin: 8 }, splitLine: { show: false } }
        ],
        series: [
            {
                name: '旅游总收入', type: 'bar', yAxisIndex: 0, barWidth: '40%',
                data: rev.map(function(v) { return { value: v, itemStyle: { borderRadius: [4, 4, 0, 0], color: '#00ff88' } }; }),
                markPoint: {
                    data: [
                        { name: '突破千亿', coord: [yrs.indexOf('2010'), rev[yrs.indexOf('2010')]], value: '2010: 突破千亿', symbol: 'pin', symbolSize: 45, itemStyle: { color: '#ff6b35' }, label: { color: '#fff', fontSize: 10, formatter: '突破千亿' } },
                        { name: '突破2000亿', coord: [yrs.indexOf('2013'), rev[yrs.indexOf('2013')]], value: '2013: 突破2000亿', symbol: 'pin', symbolSize: 45, itemStyle: { color: '#ff6b35' }, label: { color: '#fff', fontSize: 10, formatter: '突破2000亿' } },
                        { name: '达到7636亿', coord: [yrs.indexOf('2018'), rev[yrs.indexOf('2018')]], value: '2018: 7636亿', symbol: 'pin', symbolSize: 48, itemStyle: { color: '#ff6b35' }, label: { color: '#fff', fontSize: 10, formatter: '7636亿' } }
                    ]
                }
            },
            { name: '国内游客', type: 'line', yAxisIndex: 1, data: vis, smooth: true, lineStyle: { color: '#00d4ff', width: 2 }, itemStyle: { color: '#00d4ff' }, symbol: 'circle', symbolSize: 6 }
        ]
    }, true);
}

function formatMapMetricValue(value, metric) {
    if (value == null || isNaN(value)) return '--';
    if (metric === 'revenue') return value.toFixed(1) + '亿元';
    if (metric === 'spending') return value.toFixed(0) + '元';
    return (value / 10000).toFixed(2) + '亿';
}

function getMapMetricLabel(metric) {
    if (metric === 'revenue') return '旅游收入';
    if (metric === 'spending') return '人均花费';
    return '接待人次';
}

function switchMapMetric(metric) {
    currentMapMetric = metric;
    document.querySelectorAll('.map-metric-tab').forEach(function(btn) {
        btn.classList.toggle('active', btn.dataset.mapMetric === metric);
    });
    if (globalData) renderMap(globalData, currentYear);
}

function renderMap(data, year) {
    year = year || '2018';
    var cd = data.city_domestic, md = [];
    var cityCoords = {
        '石家庄': [114.5149, 38.0428],
        '唐山': [118.1802, 39.6309],
        '秦皇岛': [119.5866, 39.9425],
        '邯郸': [114.5391, 36.6256],
        '邢台': [114.5048, 37.0706],
        '保定': [115.4646, 38.8739],
        '张家口': [114.8841, 40.8119],
        '承德': [117.9392, 40.9762],
        '沧州': [116.8575, 38.3106],
        '廊坊': [116.6838, 39.5383],
        '衡水': [115.6659, 37.7351]
    };
    var metric = currentMapMetric || 'visitors';
    var metricLabel = getMapMetricLabel(metric);
    Object.keys(cd).forEach(function(k) {
        if (!k.startsWith(year + '_') || k.includes('合计') || k.includes('含') || k.includes('总计') || k.includes('全省') || k.includes('河北省')) return;
        var n = k.replace(year + '_', '').replace('市', '');
        if (n === '辛集' || n === '定州') return;
        var row = cd[k];
        var v = metric === 'revenue' ? (row['创收_亿元'] || row['旅游收入_亿元']) : metric === 'spending' ? row['人均花费_元'] : row['接待人次_万人次'];
        if (v != null) md.push({ name: n, value: Math.round(v * 100) / 100 });
    });
    var dom = document.getElementById('map-chart');
    if (!dom) return;
    if (!mapChart || mapChart.isDisposed && mapChart.isDisposed()) {
        if (mapChart) {
            var idx0 = allCharts.indexOf(mapChart);
            if (idx0 > -1) allCharts.splice(idx0, 1);
        }
        mapChart = echarts.init(dom);
        allCharts.push(mapChart);
    }

    var values = md.map(function(d) { return d.value; });
    var maxV = Math.max.apply(null, values);
    var minV = Math.min.apply(null, values);
    var totalV = values.reduce(function(a, b) { return a + b; }, 0);
    var topCities = md.slice().sort(function(a, b) { return b.value - a.value; }).slice(0, 5);
    var labelData = md.map(function(d) {
        var coord = cityCoords[d.name];
        return coord ? { name: d.name, value: coord.concat(d.value) } : null;
    }).filter(Boolean);

    function applyMapOption() {
        mapChart.setOption({
                tooltip: {
                    trigger: 'item',
                    formatter: function(p) {
                        var val = Array.isArray(p.value) ? p.value[2] : p.value;
                        var text = val == null ? '无数据' : formatMapMetricValue(val, metric);
                        var rank = topCities.findIndex(function(item) { return item.name === p.name; }) + 1;
                        var rankText = rank > 0 ? '<div style="font-size:12px;color:#FFD700;margin-top:3px">' + metricLabel + '排名：TOP ' + rank + '</div>' : '';
                        return '<div style="min-width:150px;padding:2px 0">' +
                               '<div style="font-size:15px;font-weight:bold;color:#00d4ff;margin-bottom:6px">' + p.name + '市</div>' +
                               '<div style="font-size:12px;color:#dbeafe">' + year + '年' + metricLabel + '</div>' +
                               '<div style="font-size:18px;color:#00ff88;font-weight:bold;margin-top:2px">' + text + '</div>' + rankText + '</div>';
                    },
                    backgroundColor: 'rgba(4,18,38,0.92)',
                    borderColor: '#00d4ff',
                    borderWidth: 1,
                    padding: [10, 14],
                    extraCssText: 'box-shadow:0 0 18px rgba(0,212,255,.35);border-radius:8px;',
                    textStyle: { color: '#fff' }
                },
                visualMap: {
                    min: minV,
                    max: maxV,
                    left: '4%',
                    bottom: '7%',
                    calculable: false,
                    itemWidth: 12,
                    itemHeight: 90,
                    text: ['高热度', '低热度'],
                    textStyle: { color: '#dbeafe', fontSize: 11 },
                    inRange: { color: ['#102a43', '#0b5f82', '#00a6c8', '#00e5ff', '#ffd166'] },
                    borderColor: 'rgba(0,229,255,0.38)',
                    backgroundColor: 'rgba(4,18,38,0.52)'
                },
                graphic: [
                    {
                        type: 'group',
                        right: 10,
                        top: 10,
                        children: [
                            { type: 'rect', shape: { width: 136, height: 54, r: 10 }, style: { fill: 'rgba(4,18,38,0.72)', stroke: 'rgba(0,229,255,0.48)', lineWidth: 1, shadowBlur: 10, shadowColor: 'rgba(0,229,255,0.28)' } },
                            { type: 'text', left: 12, top: 9, style: { text: year + '年' + metricLabel, fill: '#a7c7ff', font: '11px sans-serif' } },
                            { type: 'text', left: 12, top: 29, style: { text: metric === 'spending' ? '消费热力' : formatMapMetricValue(totalV, metric), fill: '#00ffcc', font: 'bold 16px sans-serif' } }
                        ]
                    }
                ],
                geo: {
                    map: 'hebei',
                    roam: false,
                    layoutCenter: ['50%', '52%'],
                    layoutSize: '92%',
                    itemStyle: {
                        borderColor: 'rgba(125,234,255,0.86)',
                        borderWidth: 1.4,
                        shadowBlur: 18,
                        shadowColor: 'rgba(0,229,255,0.32)',
                        areaColor: '#102a43'
                    },
                    emphasis: {
                        label: { color: '#ffffff', fontSize: 14, fontWeight: 'bold' },
                        itemStyle: { areaColor: '#ffd166', shadowBlur: 28, shadowColor: 'rgba(255,209,102,0.85)' }
                    },
                    label: {
                        show: false
                    }
                },
                series: [
                    {
                        name: '旅游热力',
                        type: 'map',
                        map: 'hebei',
                        geoIndex: 0,
                        selectedMode: false,
                        data: md,
                        emphasis: { disabled: false }
                    },
                    {
                        name: '城市标牌',
                        type: 'scatter',
                        coordinateSystem: 'geo',
                        data: labelData,
                        symbol: 'pin',
                        symbolSize: function(val) { return Math.max(18, Math.min(32, val[2] / maxV * 30)); },
                        zlevel: 3,
                        label: {
                            show: true,
                            formatter: function(p) { return '{city|' + p.name + '}\n{num|' + formatMapMetricValue(p.value[2], metric) + '}'; },
                            position: 'top',
                            distance: 2,
                            rich: {
                                city: { color: '#ffffff', fontSize: 11, fontWeight: 'bold', align: 'center', lineHeight: 16, textShadowBlur: 4, textShadowColor: '#000' },
                                num: { color: '#00ffcc', fontSize: 10, fontWeight: 'bold', align: 'center', lineHeight: 14, textShadowBlur: 4, textShadowColor: '#000' }
                            }
                        },
                        itemStyle: {
                            color: function(p) {
                                var r = p.value[2] / maxV;
                                if (r >= 0.85) return '#ffd166';
                                if (r >= 0.6) return '#00ffcc';
                                return '#00d4ff';
                            },
                            borderColor: '#ffffff',
                            borderWidth: 1,
                            shadowBlur: 12,
                            shadowColor: 'rgba(0,229,255,0.75)'
                        },
                        emphasis: { scale: 1.2 }
                    },
                    {
                        name: '热门城市光圈',
                        type: 'effectScatter',
                        coordinateSystem: 'geo',
                        data: labelData.filter(function(d) { return topCities.some(function(t) { return t.name === d.name; }); }),
                        symbolSize: function(val) { return Math.max(10, Math.min(24, val[2] / maxV * 24)); },
                        showEffectOn: 'render',
                        rippleEffect: { brushType: 'stroke', scale: 3.5, period: 4 },
                        zlevel: 2,
                        label: { show: false },
                        itemStyle: { color: '#ffd166', shadowBlur: 18, shadowColor: '#ffd166' }
                    }
                ]
            });
            mapChart.off('click');
            mapChart.on('click', function(p) {
                if (p.name && citySpots[p.name]) {
                    currentSelectedCity = p.name;
                    renderSideCityPanel(p.name, data, year);
                }
            });
            var defaultCity = currentSelectedCity && citySpots[currentSelectedCity]
                ? currentSelectedCity
                : (topCities[0] && topCities[0].name ? topCities[0].name : '保定');
            currentSelectedCity = defaultCity;
            renderSideCityPanel(defaultCity, data, year);
    }

    if (hebeiGeoJson) {
        applyMapOption();
    } else {
        fetch('https://geo.datav.aliyun.com/areas_v3/bound/130000.json')
            .then(function(r) { return r.json(); })
            .then(function(gj) {
                gj.features.forEach(function(f) { var nm = f.properties.name; if (nm.endsWith('市')) f.properties.name = nm.slice(0, -1); });
                hebeiGeoJson = gj;
                echarts.registerMap('hebei', gj);
                applyMapOption();
            });
    }
}

function renderSideCityPanel(cityName, data, year) {
    var title = document.getElementById('side-city-name');
    var badge = document.getElementById('side-city-year');
    var list = document.getElementById('side-spot-list');
    var chartDom = document.getElementById('side-trend-chart');
    if (!title || !badge || !list || !chartDom) return;

    title.textContent = cityName + '市';
    badge.textContent = (year || currentYear) + '年';

    var row = data.city_domestic[(year || currentYear) + '_' + cityName + '市'] || {};
    var baseRow = data.city_domestic['2008_' + cityName + '市'] || {};
    var visitors = row['接待人次_万人次'];
    var revenue = row['创收_亿元'] || row['旅游收入_亿元'];
    var spending = row['人均花费_元'];
    var baseVisitors = baseRow['接待人次_万人次'];
    var growthText = visitors && baseVisitors ? (visitors / baseVisitors).toFixed(2) + '倍' : '--';
    var visitorsEle = document.getElementById('side-visitors');
    var revenueEle = document.getElementById('side-revenue');
    var spendingEle = document.getElementById('side-spending');
    var growthEle = document.getElementById('side-growth');
    if (visitorsEle) visitorsEle.textContent = visitors ? (visitors / 10000).toFixed(2) + '亿' : '--';
    if (revenueEle) revenueEle.textContent = revenue ? revenue.toFixed(1) + '亿' : '--';
    if (spendingEle) spendingEle.textContent = spending ? spending.toFixed(0) + '元' : '--';
    if (growthEle) growthEle.textContent = growthText;

    var spots = citySpots[cityName] || [];
    list.innerHTML = spots.map(function(s) {
        return '<div class="spot-item"><span class="spot-name">' + s.name + '</span><span class="spot-type" style="background:' + (spotTypeColors[s.type] || 'rgba(0,212,255,0.2)') + '33;color:' + (spotTypeColors[s.type] || '#00d4ff') + '">' + s.type + '</span></div>';
    }).join('') || '<div class="spot-item"><span class="spot-name">暂无景点数据</span></div>';

    var yd = getCityYearData(cityName, data);
    var hint = document.getElementById('side-data-hint');
    if (hint) hint.style.display = 'none';
    if (sideTrendChart) {
        var sideIdx = allCharts.indexOf(sideTrendChart);
        if (sideIdx > -1) allCharts.splice(sideIdx, 1);
        sideTrendChart.dispose();
    }
    sideTrendChart = echarts.init(chartDom);
    allCharts.push(sideTrendChart);
    sideTrendChart.setOption({
        tooltip: { trigger: 'axis', axisPointer: { type: 'cross' }, formatter: function(ps) { var r = ps[0].axisValue + '<br/>'; ps.forEach(function(p) { if (p.value != null) { var u = p.seriesName === '接待人次' ? '万人次' : '亿元'; r += p.marker + p.seriesName + ': ' + p.value + u + '<br/>'; } }); return r; } },
        legend: { top: 0, right: 0, textStyle: { color: '#dbeafe', fontSize: 10 }, itemWidth: 10, itemHeight: 6 },
        grid: { left: '4%', right: '5%', bottom: '8%', top: '18%', containLabel: true },
        xAxis: { type: 'category', data: yd.years, axisLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.3)' } }, axisLabel: { color: '#ffffff', fontSize: 10, interval: 1 }, axisTick: { alignWithLabel: true } },
        yAxis: [
            { type: 'value', name: '万人次', position: 'left', nameTextStyle: { color: '#00d4ff', fontSize: 10 }, axisLine: { lineStyle: { color: '#00d4ff' } }, axisLabel: { color: '#00d4ff', fontSize: 10 }, splitLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.1)' } } },
            { type: 'value', name: '亿元', position: 'right', nameTextStyle: { color: '#00ff88', fontSize: 10 }, axisLine: { lineStyle: { color: '#00ff88' } }, axisLabel: { color: '#00ff88', fontSize: 10 }, splitLine: { show: false } }
        ],
        series: [
            { name: '接待人次', type: 'bar', yAxisIndex: 0, data: yd.visitors, itemStyle: { borderRadius: [4, 4, 0, 0], color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#00e5ff' }, { offset: 1, color: '#0b5f82' }]) }, barWidth: '42%' },
            { name: '创收', type: 'line', yAxisIndex: 1, data: yd.revenue, lineStyle: { color: '#00ff88', width: 2 }, itemStyle: { color: '#00ff88' }, areaStyle: { color: 'rgba(0,255,136,0.08)' }, symbol: 'circle', symbolSize: 5, connectNulls: false }
        ]
    }, true);
}

function openCityModal(cityName, data) {
    var modal = document.getElementById('city-modal');
    document.getElementById('modal-city-name').textContent = cityName + '市旅游详情';
    var list = document.getElementById('modal-spot-list');
    var spots = citySpots[cityName] || [];
    list.innerHTML = spots.map(function(s) {
        return '<div class="spot-item"><span class="spot-name">' + s.name + '</span><span class="spot-type" style="background:' + (spotTypeColors[s.type] || 'rgba(0,212,255,0.2)') + '33;color:' + (spotTypeColors[s.type] || '#00d4ff') + '">' + s.type + '</span></div>';
    }).join('');
    var yd = getCityYearData(cityName, data);
    var hint = document.getElementById('data-hint');
    hint.style.display = 'none';
    if (modalChart) modalChart.dispose();
    modalChart = echarts.init(document.getElementById('modal-trend-chart'));
    modalChart.setOption({
        tooltip: { trigger: 'axis', axisPointer: { type: 'cross' }, formatter: function(ps) { var r = ps[0].axisValue + '<br/>'; ps.forEach(function(p) { if (p.value != null) { var u = p.seriesName === '接待人次' ? '万人次' : '亿元'; r += p.marker + p.seriesName + ': ' + p.value + u + '<br/>'; } }); return r; } },
        grid: { left: '8%', right: '8%', bottom: '3%', top: '3%', containLabel: true },
        xAxis: { type: 'category', data: yd.years, axisLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.3)' } }, axisLabel: { color: '#ffffff' }, axisTick: { alignWithLabel: true } },
        yAxis: [
            { type: 'value', name: '接待人次(万人次)', position: 'left', axisLine: { lineStyle: { color: '#00d4ff' } }, axisLabel: { color: '#00d4ff' }, splitLine: { lineStyle: { color: 'rgba(0, 212, 255, 0.1)' } } },
            { type: 'value', name: '创收(亿元)', position: 'right', axisLine: { lineStyle: { color: '#00ff88' } }, axisLabel: { color: '#00ff88' }, splitLine: { show: false } }
        ],
        series: [
            { name: '接待人次', type: 'bar', yAxisIndex: 0, data: yd.visitors, itemStyle: { borderRadius: [4, 4, 0, 0], color: '#00d4ff' }, barWidth: '40%' },
            { name: '创收', type: 'line', yAxisIndex: 1, data: yd.revenue, lineStyle: { color: '#00ff88', width: 2, type: 'dashed' }, itemStyle: { color: '#00ff88' }, symbol: 'circle', symbolSize: 6, connectNulls: false }
        ]
    }, true);
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    setTimeout(function() { if (modalChart) modalChart.resize(); }, 100);
}

function closeCityModal() {
    document.getElementById('city-modal').style.display = 'none';
    document.body.style.overflow = '';
    if (modalChart) { modalChart.dispose(); modalChart = null; }
}

function updateDateTime() {
    var n = new Date();
    document.getElementById('current-time').textContent =
        n.getFullYear() + '-' + String(n.getMonth()+1).padStart(2,'0') + '-' + String(n.getDate()).padStart(2,'0') +
        ' ' + String(n.getHours()).padStart(2,'0') + ':' + String(n.getMinutes()).padStart(2,'0') + ':' + String(n.getSeconds()).padStart(2,'0');
}

function toggleFullscreen() {
    if (!document.fullscreenElement) { document.documentElement.requestFullscreen(); document.querySelector('.fullscreen-btn').textContent = '退出'; }
    else { document.exitFullscreen(); document.querySelector('.fullscreen-btn').textContent = '全屏'; }
}

document.addEventListener('DOMContentLoaded', function() {
    updateDateTime();
    setInterval(updateDateTime, 1000);
    fetch('/api/data').then(function(r) { return r.json(); }).then(function(d) {
        globalData = d;
        allData = d;
        renderCoreMetrics(d, currentYear);
        renderCityRank(d, currentYear);
        renderAvgSpending(d, currentYear);
        renderGrowthTrend(d);
        renderTop10Countries(d, currentYear);
        renderOverseasPie(d, currentYear);
        renderTotalTrend(d);
        renderMap(d, currentYear);
    });
    window.addEventListener('resize', function() {
        allCharts.forEach(function(c) { if (c && c.resize) c.resize(); });
        if (modalChart) modalChart.resize();
    });
});
