export default function DataSource() {
    const [portfolio, setPortfolio] = useState();

    setPortfolio(portfolio){
        this.portfolio = portfolio;
    }
    getPortfolio(){
        return this.portfolio;
    }
}