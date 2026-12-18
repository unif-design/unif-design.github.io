import data from './generated/catalog.json';

// 直接渲染完整名称。交互面板含桌面和移动端两份节点，不适合作为模型输入。
export function ModelCatalog() {
  return (
    <>
      <h1>Unif 图标库</h1>
      <p>{data.summary}</p>
      <p>{data.hint}</p>
      <p>查询可用风格见 <a href="/icons/catalog.json">图标清单</a>。按宿主选用
        <a href="/icons/react-native.md">React Native</a>、
        <a href="/icons/harmony.md">HarmonyOS</a> 或
        <a href="/icons/miniprogram.md">微信小程序</a> 的接入示例。
      </p>
      {data.grouped.map(group => (
        <section key={group.title}>
          <h2>{group.title}</h2>
          <p>{group.names.join('、')}</p>
        </section>
      ))}
    </>
  );
}
