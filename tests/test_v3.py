"""V3: money, evidence grounding, live search boundaries and isolation."""
import copy, json, unittest, time
from pathlib import Path
from unittest.mock import patch
import research


class ResearchTest(unittest.TestCase):
    def setUp(self):
        self.fixture=json.loads(Path('public/evidence/case.json').read_text(encoding='utf-8'))
        self.project={"id":"lx","deal":{"raise":300,"share":10},"team":"陈砺"}

    def test_scenario_and_fixture_integrity(self):
        result=research.build_result(self.project,self.fixture)
        c=result['calculations']
        self.assertEqual(c['before']['customers'],84)
        self.assertEqual(c['after']['customers'],250)
        self.assertAlmostEqual(c['cost_increase'],100/3)
        self.assertEqual(len(result['checks']),13)
        self.assertEqual(set(x['status'] for x in result['checks']),{'PASS','FAIL','WARN','UNKNOWN'})
        self.assertEqual(set(x['status'] for x in result['founders']),{'已核实','存在冲突','证据不足','同名待确认'})
        for source in result['sources']:
            self.assertTrue((Path('public')/source['url'].lstrip('/')).is_file())
        ids={x['id'] for x in result['sources']}
        for x in result['checks']:
            self.assertTrue(set(x['sources'])<=ids)

    def test_inputs_change_calculation_and_eval(self):
        self.fixture['experiment']['ai_cost']=6
        self.fixture['contract'][0]['amount']=25
        result=research.build_result(self.project,self.fixture)
        self.assertEqual(result['calculations']['after']['customers'],200)
        cost=next(c for c in result['checks'] if c['id']=='cost')
        self.assertEqual(cost['status'],'PASS')
        self.assertIn('-33.3%',cost['basis'])

    def test_real_project_cannot_inherit_demo_evidence(self):
        result=research.build_result({'id':'real','team':'未披露'})
        self.assertEqual(result['calculations'],{})
        self.assertEqual(result['sources'],[])
        self.assertTrue(all(x['status']=='UNKNOWN' for x in result['checks']))
        self.assertTrue(all(x['status']=='证据不足' for x in result['founders']))

    def test_no_key_no_search_no_model(self):
        with patch.dict('os.environ',{'TAVILY_API_KEY':''}),patch.object(research.requests,'post') as post:
            self.assertEqual(research.search_public('测试')[0],[])
            post.assert_not_called()
        with patch.object(research,'completion') as model:
            research.extract_team({'team':'创始人：张三，博士'},False)
            model.assert_not_called()

    def test_search_returns_only_supplied_public_sources(self):
        response=type('R',(),{'raise_for_status':lambda s:None,'json':lambda s:{'results':[
            {'title':'校方主页','url':'https://example.edu/profile','content':'张三2020年毕业'},
            {'title':'坏链接','url':'javascript:alert(1)','content':'x'}]}})()
        with patch.dict('os.environ',{'TAVILY_API_KEY':'test-only'}),patch.object(research.requests,'post',return_value=response):
            hits,_=research.search_public('张三')
            self.assertEqual(len(hits),1)
            self.assertEqual(hits[0]['quote'],'张三2020年毕业')

    def test_fabricated_model_quotes_rejected(self):
        result=research.build_result({'id':'real'},sources=[{'id':'s','quote':'仅有公开摘要','url':'https://example.org','title':'摘要','person':'张三'}],people=[{'name':'张三','claim':'博士'}])
        with patch.object(research,'completion',return_value=json.dumps({'founders':[{'index':0,'status':'已核实','bpQuote':'伪造学历','sourceId':'s','sourceQuote':'伪造来源'}]})):
            research.grounded_review({'text':'创始人张三'},result)
        self.assertEqual(result['founders'][0]['status'],'同名待确认')

    def test_unrelated_search_does_not_prove_name_match(self):
        result=research.build_result({'id':'real'},sources=[{'id':'market','person':'','quote':'市场调研','topic':'market'}],people=[{'name':'张三','claim':'博士'}])
        self.assertTrue(all(x['status']=='证据不足' for x in result['founders']))

    def test_search_failure_keeps_unknown_and_logs_failure(self):
        payload=research.ResearchInput(project={'id':'real','name':'教学项目','team':'创始人：张三，博士'},search=True)
        with patch.dict('os.environ',{'TAVILY_API_KEY':'test-only'}),patch.object(research.requests,'post',side_effect=research.requests.Timeout()):
            key=research.start_job(payload)['id']
            for _ in range(100):
                if research.JOBS[key]['status']!='running': break
                time.sleep(.01)
            job=research.JOBS[key]
            self.assertEqual(job['status'],'done')
            self.assertTrue(any(x['title']=='公开信息检索未完成' for x in job['steps']))
            self.assertEqual(job['result']['sources'],[])

    def test_demo_job_never_calls_external_model(self):
        with patch.object(research,'completion') as model,patch.object(research.requests,'post') as search:
            key=research.start_job(research.ResearchInput(project=self.project,demo=True,use_model=True,search=True))['id']
            for _ in range(100):
                if research.JOBS[key]['status']!='running': break
                time.sleep(.01)
            self.assertEqual(research.JOBS[key]['status'],'done')
            self.assertEqual(len(research.JOBS[key]['steps']),8)
            model.assert_not_called();search.assert_not_called()


if __name__=='__main__': unittest.main()
