import React, { useState, useEffect, useRef } from 'react'
import {
  CloudUpload,
  FileText,
  Loader2,
  ArrowRight,
  Download,
  CheckCircle2,
  MonitorPlay,
  TriangleAlert,
  Wifi,
  RotateCcw,
  ShieldCheck,
  FileSearch,
  X,
} from 'lucide-react'
import { cases, sampleFile } from './cases'
export function UploadDialog({ online, mode, configured, add, notify, request }) {
  const [phase, setPhase] = useState('choose'),
    [error, setError] = useState(''),
    [file, setFile] = useState(null),
    [info, setInfo] = useState(null),
    [drag, setDrag] = useState(false),
    [tick, setTick] = useState(0)
  const [localRead, setLocalRead] = useState(false)
  const ref = useRef(),
    controller = useRef()
  useEffect(() => () => controller.current?.abort(), [])
  useEffect(() => {
    if (phase === 'analyze') {
      setTick(0)
      let t = setInterval(() => setTick((a) => a + 1), 1000)
      return () => clearInterval(t)
    }
  }, [phase])
  const submit = async (doc, preview) => {
    controller.current?.abort()
    const ctrl = new AbortController()
    controller.current = ctrl
    let d = new FormData()
    d.append('file', doc)
    setError('')
    setPhase(preview ? 'parse' : 'analyze')
    try {
      const response = await request(preview ? 'preview' : online ? 'analyze' : 'analyze-local', {
        method: 'POST',
        body: d,
        signal: ctrl.signal,
      })
      if (ctrl.signal.aborted) return
      if (preview) {
        setInfo(response)
        setPhase('review')
      } else {
        add(response)
        notify('已完成分析 · 匹配到 ' + response.evidence.length + ' 条原文引文')
      }
    } catch (e) {
      if (ctrl.signal.aborted) return
      setError(e.message === 'Failed to fetch' ? '本机服务未连接，请重新启动。' : e.message)
      setPhase(preview ? 'choose' : 'review')
    }
  }
  const pick = (f) => {
    if (!f) return
    setError('')
    setInfo(null)
    if (!/\.(pdf|pptx|docx|md|txt)$/i.test(f.name)) {
      setError('暂不支持该格式，请上传 PDF、DOCX、PPTX、TXT 或 MD。')
      return
    }
    if (f.size > 20 * 1024 * 1024) {
      setError('文件不能超过 20 MB。')
      return
    }
    setFile(f)
    submit(f, true)
  }
  const sample = async () => {
    try {
      let r = await fetch('/sample.pdf')
      if (!r.ok) throw Error()
      pick(new File([await r.blob()], sampleFile, { type: 'application/pdf' }))
    } catch {
      setError('未能读取内置材料，请选择本机文件。')
    }
  }
  function reset() {
    controller.current?.abort()
    setPhase('choose')
    setFile(null)
    setInfo(null)
    setError('')
  }
  const fallback = () => {
    reset()
    mode(false)
  }
  if (!online && !localRead)
    return (
      <div className="demochoice">
        <div className="notice">
          <h3>
            <MonitorPlay size={18} /> 选择课堂案例
          </h3>
          <p>
            演示案例无需密钥。也可在本机读取自己的BP，离线模式只提取自述与融资数字，未知事实保持待核验。
          </p>
        </div>
        {cases.map((q) => (
          <button className="option" key={q.id} onClick={() => add(q)}>
            <FileText />
            <span>
              <b>{q.name}</b>
              <p>{q.product}</p>
            </span>
            <ArrowRight />
          </button>
        ))}
        <div className="btnrow">
          <button className="btn primary" onClick={()=>setLocalRead(true)}><CloudUpload size={16}/>本机读取新 BP</button>
          <a className="btn" href="/sample.pdf" download={sampleFile}>
            <Download />
            下载案例 BP
          </a>
          {configured && (
            <button className="btn primary" onClick={() => mode(true)}>
              <Wifi />
              切换实时模式
            </button>
          )}
        </div>
      </div>
    )
  return (
    <div className="uploadbody">
      {phase === 'choose' && (
        <>
          <input
            type="file"
            ref={ref}
            onChange={(e) => {
              pick(e.target.files?.[0])
              e.target.value = ''
            }}
            hidden
            accept=".pdf,.docx,.pptx,.txt,.md"
          />
          <button
            className={'drop ' + (drag ? 'drag' : '')}
            onDragOver={(e) => {
              e.preventDefault()
              setDrag(true)
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDrag(false)
              pick(e.dataTransfer.files[0])
            }}
            onClick={() => ref.current.click()}
          >
            <CloudUpload size={35} />
            <h3>拖入文件，或点击选择 BP</h3>
            <p>PDF、DOCX、PPTX、TXT、MD · 最大 20 MB</p>
          </button>
          <div className="examplepick">
            <FileText />
            <div>
              <b>砺芯科技</b>
              <p>教学案例 · 4 页 PDF</p>
            </div>
            <button onClick={sample}>
              使用样例 <ArrowRight size={16} />
            </button>
          </div>
        </>
      )}
      {phase === 'parse' && (
        <div className="waiting">
          <Loader2 className="spin" />
          <h3>正在本机提取文字</h3>
        </div>
      )}
      {phase === 'review' && info && (
        <>
          <div className="section-head">
            <h3>
              <FileText size={18} /> {file.name}
            </h3>
            <button className="subtle" onClick={reset}>
              重选文件
            </button>
          </div>
          <p>
            已提取 {info.chars.toLocaleString()} 字 · {info.units} 个文本片段
          </p>
          <div className="preview">{info.preview}</div>
          {info.truncated && (
            <p className="warning">文档较长，本次分析选取开头与末尾的部分文字，中间信息可能遗漏。</p>
          )}
          {info.empty > 0 && (
            <p className="warning">{info.empty} 页未提取到文字，图片内容不参与分析。</p>
          )}
        </>
      )}
      {phase === 'analyze' && (
        <div className="waiting">
          <Loader2 className="spin" size={34} />
          <h3>{online ? 'DeepSeek 正在研判项目' : '正在本机读取BP与融资数字'}</h3>
          <p>
            {file.name} · 已用 {tick} 秒
          </p>
          <div className="progresslist">
            <span>
              <CheckCircle2 size={18} />
              本机文字提取完成
            </span>
            <span>
              <Loader2 size={18} className="spin" />
              分析科研证据、商业验证与投资逻辑
            </span>
            <span>
              <FileSearch size={18} />
              返回后匹配引文、生成报告
            </span>
          </div>
          <button className="subtle" onClick={fallback}>
            停止等待，进入演示模式
            <ArrowRight />
          </button>
        </div>
      )}
      {error && (
        <div className="failure" role="alert">
          <TriangleAlert size={18} />
          {error}
        </div>
      )}
      {['choose', 'review'].includes(phase) && (
        <>
          <p className="privacy">
            <ShieldCheck />
            {online ? '点击“开始分析”后将向DeepSeek发送提取文字。请使用已获授权的脱敏材料。' : '当前仅在本机解析，不调用DeepSeek或外部搜索。离线结果只整理自述，不核实真实性。'}报告和提取文字保存在当前浏览器，可在项目池删除。
          </p>
          <div className="btnrow">
            <button className="btn" onClick={fallback}>
              <MonitorPlay />
              使用演示模式
            </button>
            {phase === 'review' && (
              <button className="btn primary" onClick={() => submit(file, false)}>
                {error ? '重新分析' : '开始分析'} <ArrowRight />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
