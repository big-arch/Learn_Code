import { Component } from 'react'
import type { ReactNode } from 'react'

// A failed lazy import must leave the navigation, the user's profile and the
// other lessons available. Reloading the document is always a user decision.
export class SectionBoundary extends Component<{children: ReactNode; home?:()=>void}, {failed:boolean}> {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    if(!this.state.failed)return this.props.children
    return <section className="arena-unavailable" role="alert">
      <h1>Раздел не загрузился</h1>
      <p>Проверь соединение и обнови страницу. Другие занятия доступны в меню.</p>
      <div>
        <button type="button" onClick={()=>window.location.reload()}>Обновить страницу</button>
        {this.props.home&&<button type="button" onClick={this.props.home}>На главную</button>}
      </div>
    </section>
  }
}
