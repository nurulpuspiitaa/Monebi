
/* Monetra — Personal Finance, Made Clear
   Vanilla JavaScript for transactions, custom categories, charts, swipe input and navigation.
*/
(() => {
  "use strict";
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const STORAGE_KEY = "monetra_data_v1";
const defaultCategories = {
  expense: [
    "Food & Drinks",
    "Transportation",
    "Shopping",
    "Bills",
    "Health",
    "Entertainment",
    "Saving"
  ],
  income: [
    "Salary",
    "Business",
    "Freelance",
    "Gift",
    "Other Income"
  ]
};

  const icons = { "Food & Drink":"🍜","Transportation":"🚗","Shopping":"🛍️","Bills":"🧾","Health":"💊","Education":"📚","Entertainment":"🎬","Other":"📦","Salary":"💼","Business":"🏪","Freelance":"💻","Gift":"🎁","Saving":"💰" };
  let data = loadData();
  let categoryChart, comparisonChart, trendChart;
  let trendPeriod = "month", trendCategory = "all", sortOrder = "newest";
  let currentSlide = "expense";

 function loadData(){
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if(saved && Array.isArray(saved.transactions)){
      saved.categories = saved.categories || {};

      saved.categories.expense = [
        ...new Set([
          ...defaultCategories.expense,
          ...(saved.categories.expense || [])
        ])
      ];

      saved.categories.income = [
        ...new Set([
          ...defaultCategories.income,
          ...(saved.categories.income || [])
        ])
      ];

      saved.goals = saved.goals || [];

      return saved;
    }
  } catch(e){}

  return {
    transactions:[],
    categories:{
      expense:[...defaultCategories.expense],
      income:[...defaultCategories.income]
    },
    goals:[]
  };
}


  function persist(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }

  function uid(){ return `${Date.now()}-${Math.random().toString(16).slice(2)}`; }

  function money(n){ return new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n)||0); }

  function dateString(d){ return new Date(d).toISOString().slice(0,10); }

  function today(){ return dateString(new Date()); }

  function updateTodayLabel(){
  const el = byId("todayLabel");
  if(!el) return;

  const date = new Date();

  const formatted = date.toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  });

  el.textContent = `Today · ${formatted}`;
}

  function byId(id){ return document.getElementById(id); }

  function ensureCategoryLists(){
  const expenseSelect = byId("expenseCategory");
  const incomeSelect = byId("incomeCategory");
  const historySelect = byId("transactionCategoryFilter");
  const trendSelect = byId("trendCategory");

  function populate(select, categories, label){
    if(!select) return;

    const current = select.value;
    select.innerHTML = `<option value="">${label}</option>`;

    categories.forEach(category=>{
      select.insertAdjacentHTML(
        "beforeend",
        `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`
      );
    });
    if([...select.options].some(option=>option.value===current)){
      select.value=current;
    }
  }

  populate(expenseSelect,data.categories.expense,"Choose category");
  populate(incomeSelect,data.categories.income,"Choose category");

  const allCategories = [
    ...new Set([
      ...data.categories.expense,
      ...data.categories.income
    ])
  ];

  populate(historySelect,allCategories,"All categories");
  populate(trendSelect,data.categories.expense,"All categories");
}

  function escapeHTML(s){return String(s).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}


  function fillGoalOptions(){
  const sel=byId("savingGoal");
  if(!sel)return;

  const current=sel.value;
  sel.innerHTML='<option value="">General saving</option>';

  data.goals.forEach(g=>{
    sel.insertAdjacentHTML(
      "beforeend",
      `<option value="${escapeHTML(g.id)}">${escapeHTML(g.name)}</option>`
    );
  });

  if([...sel.options].some(o=>o.value===current)){
    sel.value=current;
  }
}


function totals(){
  const incomes = data.transactions
    .filter(t => t.type === "income")
    .reduce((s,t) => s + t.amount, 0);

  const expenses = data.transactions
    .filter(t => t.type === "expense" && t.category !== "Saving")
    .reduce((s,t) => s + t.amount, 0);

  // Legacy Saving transactions
  const savings = data.transactions
    .filter(t => t.type === "expense" && t.category === "Saving")
    .reduce((s,t) => s + t.amount, 0);

  // New Allocation transactions
  const allocations = data.transactions
    .filter(t => t.type === "allocation")
    .reduce((s,t) => s + t.amount, 0);

  return {
    incomes,
    expenses,
    savings,
    allocations,
    balance: incomes - expenses - savings - allocations
  };
}


  function setText(selector,value){const el=$(selector);if(el)el.textContent=value;}


function updateSummary(){
  const t = totals();

  setText("#availableBalance", money(t.balance));
  setText("#totalIncome", money(t.incomes));
  setText("#totalExpenses", money(t.expenses));
}


function addTransaction(type){
  const formId = {
    expense: "expenseForm",
    income: "incomeForm",
    allocation: "allocationForm"
  };

  const form = byId(formId[type]);
  if(!form) return;

  const amountInput = byId(
    type === "expense" ? "expenseAmount" :
    type === "income" ? "incomeAmount" :
    "allocationAmount"
  );

  const amount = Number(amountInput.value);

  if(!amount || amount <= 0){
    amountInput.focus();
    alert("Please enter a valid amount.");
    return;
  }

  let transaction;

  if(type === "allocation"){
    const goalInput = byId("allocationGoal");
    const nameInput = byId("allocationName");
    const dateInput = byId("allocationDate");
    const notesInput = byId("allocationNotes");

    transaction = {
      id: uid(),
      type: "allocation",
      amount,
      category: "Allocation",
      goalId: goalInput?.value || "",
      name: nameInput?.value.trim() || "",
      date: dateInput?.value || today(),
      notes: notesInput?.value.trim() || "",
      paymentMethod: "",
      createdAt: Date.now()
    };
  } else {
    const categoryInput = byId(
      type === "expense" ? "expenseCategory" : "incomeCategory"
    );

    const dateInput = byId(
      type === "expense" ? "expenseDate" : "incomeDate"
    );

    const nameInput = byId(
      type === "expense" ? "expenseName" : "incomeName"
    );

    const notesInput = byId(
      type === "expense" ? "expenseNotes" : "incomeNotes"
    );

    if(!categoryInput.value){
      categoryInput.focus();
      alert("Please choose a category.");
      return;
    }

    transaction = {
      id: uid(),
      type,
      amount,
      category: categoryInput.value,
      date: dateInput.value || today(),
      name: nameInput.value.trim(),
      notes: notesInput.value.trim(),

      paymentMethod: type === "expense"
        ? (byId("expensePaymentMethod")?.value || "")
        : "",

      goalId: type === "expense" && categoryInput.value === "Saving"
        ? (byId("savingGoal")?.value || "")
        : "",

      createdAt: Date.now()
    };
  }

  data.transactions.push(transaction);
  persist();

  form.reset();

  const dateField = byId(
    type === "expense" ? "expenseDate" :
    type === "income" ? "incomeDate" :
    "allocationDate"
  );

  if(dateField) dateField.value = today();

  render();
  switchSlide(type);
  byId("transactionModal")?.close();
}


function renderHistory(){
  const list = byId("transactionList") || byId("historyList") || $(".transaction-list");
  if(!list) return;

  const q = (byId("historySearch")?.value || "").toLowerCase();

  const category = (
    byId("transactionCategoryFilter")?.value ||
    byId("historyCategory")?.value ||
    ""
  );

  const type = (
    byId("transactionTypeFilter")?.value ||
    byId("historyType")?.value ||
    ""
  );

  let arr = [...data.transactions].filter(t =>
    (!category || t.category === category) &&
    (!type || t.type === type) &&
    (!q || `${t.name} ${t.category} ${t.notes}`.toLowerCase().includes(q))
  );

  arr.sort((a,b) =>
    sortOrder === "newest"
      ? new Date(b.date) - new Date(a.date)
      : new Date(a.date) - new Date(b.date)
  );

  if(!arr.length){
    list.innerHTML = '<div class="empty-state">No transactions yet.</div>';
    return;
  }

  list.innerHTML = arr.map(t => {
    const isIncome = t.type === "income";
    const isAllocation = t.type === "allocation";

    const typeLabel = isIncome
      ? "Income"
      : isAllocation
      ? "Allocation"
      : "Expense";

    const amountSign = isIncome ? "+" : "−";

    return `
      <article class="transaction-item" data-id="${escapeHTML(t.id)}">

        <div class="transaction-icon">
          ${icons[t.category] || (isAllocation ? "🎯" : "💳")}
        </div>

        <div class="transaction-info">
          <strong>${escapeHTML(t.name || t.category)}</strong>
          <small>
            ${escapeHTML(typeLabel)} · ${escapeHTML(t.date)}
            ${t.notes ? ` · ${escapeHTML(t.notes)}` : ""}
          </small>
        </div>

        <div class="transaction-amount ${t.type}">
          ${amountSign}${money(t.amount)}
          <button
            class="delete-transaction"
            data-delete="${escapeHTML(t.id)}"
            aria-label="Delete transaction"
          >×</button>
        </div>

      </article>
    `;
  }).join("");
}


function renderCharts(){
  if(!window.Chart) return;

  // Expense by Category
  const grouped = {};

  data.transactions
    .filter(t => t.type === "expense" && t.category !== "Saving")
    .forEach(t => {
      grouped[t.category] = (grouped[t.category] || 0) + t.amount;
    });

  const catCtx = byId("categoryChart");
  const catEmpty = byId("chartEmpty");

  const hasExpenseData = Object.keys(grouped).length > 0;

  if(catEmpty) catEmpty.style.display = hasExpenseData ? "none" : "block";

  if(catCtx){
    if(categoryChart) categoryChart.destroy();

    categoryChart = new Chart(catCtx, {
      type: "doughnut",
      data: {
        labels: Object.keys(grouped),
        datasets: [{
          data: Object.values(grouped)
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {position: "bottom"}
        }
      }
    });
  }

  // Income vs Expenses vs Allocation vs Available Balance
  const t = totals();
  const ctx = byId("incomeExpenseChart");
  const comparisonEmpty = byId("incomeExpenseChartEmpty");

  const allocations = data.transactions
    .filter(tr => tr.type === "allocation")
    .reduce((sum, tr) => sum + tr.amount, 0);

  const available = t.incomes - t.expenses - allocations;

  const hasComparisonData = t.incomes > 0;

  if(comparisonEmpty){
    comparisonEmpty.style.display = hasComparisonData ? "none" : "block";
  }

  if(ctx){
    if(comparisonChart){
      comparisonChart.destroy();
      comparisonChart = null;
    }

    if(hasComparisonData){

      const expensePercent = (t.expenses / t.incomes) * 100;
      const allocationPercent = (allocations / t.incomes) * 100;
      const availablePercent = (available / t.incomes) * 100;

      comparisonChart = new Chart(ctx, {
        type: "bar",
        data: {
          labels: ["Income"],
          datasets: [
            {
              label: "Expenses",
              data: [expensePercent],
              backgroundColor: "#F28DA8"
            },
            {
              label: "Allocation",
              data: [allocationPercent],
              backgroundColor: "#65BFA1"
            },
            {
              label: "Available Balance",
              data: [availablePercent],
              backgroundColor: "#8DA5EE"
            }
          ]
        },
        options: {
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: {
              stacked: true,
              min: 0,
              max: 100,
              display: false
            },
            y: {
              stacked: true,
              grid: {
                display: false
              }
            }
          },
          plugins: {
            legend: {
              display: true,
              position: "bottom"
            },
            tooltip: {
              callbacks: {
                label: function(context){
                  const amounts = [
                    t.expenses,
                    allocations,
                    available
                  ];

                  const percentages = [
                    expensePercent,
                    allocationPercent,
                    availablePercent
                  ];

                  const index = context.datasetIndex;

                  return percentages[index].toFixed(1) +
                    "% · " + money(amounts[index]);
                }
              }
            }
          }
        }
      });
    }
  }

  renderTrend();
}


  function renderTrend(){
    if(!window.Chart)return;
    const ctx=byId("trendChart")||byId("expenseTrendChart");if(!ctx)return;
    const now=new Date();let filtered=data.transactions.filter(t=>t.type==="expense"&&t.category!=="Saving"&&(trendCategory==="all"||t.category===trendCategory));
    if(trendPeriod==="month"){filtered=filtered.filter(t=>{const d=new Date(t.date);return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();});}
    else if(trendPeriod==="year"){filtered=filtered.filter(t=>new Date(t.date).getFullYear()===now.getFullYear());}
    const buckets={};
    filtered.forEach(t=>{const d=new Date(t.date);const key=trendPeriod==="year"?d.toLocaleString("en",{month:"short"}):t.date.slice(0,10);buckets[key]=(buckets[key]||0)+t.amount;});
    if(trendPeriod==="year"){const order=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];order.forEach(k=>buckets[k]=buckets[k]||0);}
    if(trendChart)trendChart.destroy();trendChart=new Chart(ctx,{type:"line",data:{labels:Object.keys(buckets),datasets:[{label:"Expenses",data:Object.values(buckets),tension:.3,fill:false}]},options:{responsive:true,plugins:{legend:{display:false}}}});
  }


  function renderGoals(){
    const goalList=byId("goalList")||$(".goal-list");if(!goalList)return;
    goalList.innerHTML=data.goals.length?data.goals.map(g=>{
      const saved=data.transactions.filter(t=>t.category==="Saving"&&t.goalId===g.id).reduce((s,t)=>s+t.amount,0);
      const pct=g.target?Math.min(100,saved/g.target*100):0;
      return `<div class="goal-card"><strong>${escapeHTML(g.name)}</strong><div>${money(saved)} / ${money(g.target)}</div><progress max="100" value="${pct}"></progress><button data-delete-goal="${escapeHTML(g.id)}">Delete</button></div>`;
    }).join(""):'<p class="empty-state">No goals created yet.</p>';
  }


  function render(){ensureCategoryLists();fillGoalOptions();updateSummary();renderHistory();renderCharts();renderGoals();}


function switchSlide(slide){
  currentSlide = slide;

  const expense = byId("expenseSlide");
  const income = byId("incomeSlide");
  const allocation = byId("allocationSlide");

  if(expense) expense.classList.toggle("active", slide === "expense");
  if(income) income.classList.toggle("active", slide === "income");
  if(allocation) allocation.classList.toggle("active", slide === "allocation");

  $$(".transaction-tab").forEach(button => {
    const isActive = button.dataset.slide === slide;
    button.classList.toggle("active", isActive);
  });
}



function initSwipe(){
  $$(".transaction-tab").forEach(button => {
    button.addEventListener("click", () => {
      switchSlide(button.dataset.slide);
    });
  });
}


function openCategoryModal(type){
  const modal = byId("categoryModal");
  if(!modal) return;

  byId("categoryType").value = type || "expense";
  modal.showModal();

  byId("newCategory").focus();
}


function closeCategoryModal(){
  const modal = byId("categoryModal");
  if(modal) modal.close();
}


function saveCustomCategory(){
  const name = byId("newCategory")?.value.trim();
  const type = byId("categoryType")?.value || "expense";

  if(!name){
    byId("newCategory")?.focus();
    return;
  }

  if(data.categories[type].some(c => c.toLowerCase() === name.toLowerCase())){
    alert("Category already exists.");
    return;
  }

  data.categories[type].push(name);
  persist();

  byId("newCategory").value = "";
  closeCategoryModal();
  render();
}


  function createGoal(){
    const name=byId("goalName")?.value.trim(),target=Number(byId("goalTarget")?.value);
    if(!name||!target||target<=0){alert("Please enter a goal name and target amount.");return;}
    data.goals.push({id:uid(),name,target});persist();if(byId("goalName"))byId("goalName").value="";if(byId("goalTarget"))byId("goalTarget").value="";render();
  }


  function nav(page){
    $$(".page,[data-page]").forEach(el=>{if(el.dataset.page)el.classList.toggle("active",el.dataset.page===page);});
    $$(".nav-item").forEach(el=>el.classList.toggle("active",el.dataset.page===page));
    const pageEl=byId(page+"Page");if(pageEl)pageEl.classList.add("active");
  }


  function bind(){


    byId("expenseForm")?.addEventListener("submit",e=>{e.preventDefault();addTransaction("expense");});

// Transaction Modal
byId("openTransactionModal")?.addEventListener("click", () => {
  byId("transactionModal")?.showModal();
});

byId("transactionModal")?.addEventListener("click", e => {
  if(e.target === e.currentTarget){
    e.currentTarget.close();
  }
});
 byId("incomeForm")?.addEventListener("submit",e=>{e.preventDefault();addTransaction("income");});

byId("allocationForm")?.addEventListener("submit",e=>{
  e.preventDefault();
  addTransaction("allocation");
});

    byId("addExpense")?.addEventListener("click",()=>addTransaction("expense"));
    byId("addIncome")?.addEventListener("click",()=>addTransaction("income"));
    $$("[data-add-category]").forEach(b=>b.addEventListener("click",()=>openCategoryModal(b.dataset.addCategory)));
    byId("addCategoryBtn")?.addEventListener("click",()=>openCategoryModal(byId("newCategoryType")?.value||"expense"));
    byId("saveCategory")?.addEventListener("click",saveCustomCategory);
    byId("categoryForm")?.addEventListener("submit",e=>{e.preventDefault();saveCustomCategory();});
    byId("closeCategoryModal")?.addEventListener("click",closeCategoryModal);
    byId("cancelCategory")?.addEventListener("click",closeCategoryModal);
    byId("categoryModal")?.addEventListener("click",e=>{if(e.target===e.currentTarget)closeCategoryModal();});
    byId("goalForm")?.addEventListener("submit",e=>{e.preventDefault();createGoal();});
    byId("createGoal")?.addEventListener("click",createGoal);
    byId("transactionList")?.addEventListener("click",e=>{const btn=e.target.closest("[data-delete]");if(btn&&confirm("Delete this transaction?")){data.transactions=data.transactions.filter(t=>t.id!==btn.dataset.delete);persist();render();}});
    byId("goalList")?.addEventListener("click",e=>{const btn=e.target.closest("[data-delete-goal]");if(btn&&confirm("Delete this goal?")){data.goals=data.goals.filter(g=>g.id!==btn.dataset.deleteGoal);persist();render();}});
    ["historySearch","historyCategory","historyType"].forEach(id=>byId(id)?.addEventListener("input",renderHistory));
    byId("historySort")?.addEventListener("change",e=>{sortOrder=e.target.value;renderHistory();});
    byId("trendPeriod")?.addEventListener("change",e=>{trendPeriod=e.target.value;renderTrend();});
    byId("trendCategory")?.addEventListener("change",e=>{trendCategory=e.target.value||"all";renderTrend();});
    $$(".nav-item").forEach(b=>b.addEventListener("click",()=>nav(b.dataset.page)));
    initSwipe();
  }
document.addEventListener("DOMContentLoaded",()=>{
    updateTodayLabel();

    const expDate=byId("expenseDate"),incDate=byId("incomeDate");
    if(expDate&&!expDate.value)expDate.value=today();
    if(incDate&&!incDate.value)incDate.value=today();

    bind();
    render();
});
})();
