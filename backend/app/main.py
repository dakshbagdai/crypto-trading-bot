from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base, SessionLocal
from .routers import inventory, invoices, analytics, cashflow, ai_assistant, excel_import
from .seed import seed

app = FastAPI(
    title="CyberWare - Warehouse Intelligence API",
    description="Advanced warehouse management system with AI-powered insights",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(inventory.router)
app.include_router(invoices.router)
app.include_router(analytics.router)
app.include_router(cashflow.router)
app.include_router(ai_assistant.router)
app.include_router(excel_import.router)


@app.on_event("startup")
async def startup():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        from .models import Warehouse
        count = db.query(Warehouse).count()
        if count == 0:
            seed(db)
    except Exception as exc:
        print(f"[CyberWare] Seed error: {exc}")
    finally:
        db.close()


@app.get("/")
def root():
    return {"status": "online", "system": "CyberWare Intelligence", "version": "2.0.0"}


@app.get("/health")
def health():
    try:
        import sqlalchemy
        db = SessionLocal()
        db.execute(sqlalchemy.text("SELECT 1"))
        db.close()
        db_status = "connected"
    except Exception:
        db_status = "error"
    return {"status": "healthy", "database": db_status}
