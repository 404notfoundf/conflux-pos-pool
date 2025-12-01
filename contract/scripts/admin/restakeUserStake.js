require('dotenv').config();
const poolContractInfo = require("../../artifacts/contracts/cspace/PoSPool.sol/PoSPool.json");
const { InitializeMethodData } = require('../../utils/index.js');
const {conflux, Drip, format} = require("../deploy/conflux");

const poolContract = conflux.Contract({
    abi: poolContractInfo.abi,
    address: process.env.POS_POOL,
});

async function main() {
    await pool();
}

main().catch((error) => {
    console.error(error);
});

async function pool() {
    const accountInfo = await conflux.cfx.getAccount(process.env.POS_POOL);
    const posVotes = Number(Drip(accountInfo.stakingBalance).toCFX()) / 1000;
    console.log("pool total staked pos votes: ", posVotes);

    let posAddress = await poolContract.posAddress();
    posAddress = format.hex(posAddress);
    console.log('pos node address: ', posAddress);

    const posAccount = await conflux.pos.getAccount(posAddress);
    // console.log('locked', posAccount.status.locked);
    // console.log('availableVotes', posAccount.status.availableVotes);
    // console.log('inQueue length', posAccount.status.inQueue.length);
    // console.log('outQueue length', posAccount.status.outQueue);
    const unlocking = posAccount.status.outQueue.reduce((acc, cur) => acc + cur.power, 0);
    console.log('pool unlocking: ', unlocking);

    let userUnlock = await totalUnlock();
    userUnlock = Number(userUnlock.toString());
    console.log('user unlock: ', userUnlock);

    // 总共的 - 用户已经解锁的
    const needRestake = posVotes - posAccount.status.availableVotes - userUnlock;
    console.log('votes need to restake', needRestake);
    if (needRestake === 0) return;

    // 可以重新质押的 = needRestake - 待解锁的
    const availableForRestake = needRestake - unlocking;
    console.log('Available for restake', availableForRestake);
}

async function totalUnlock() {
    let total = 0n;
    const stakerCount = await poolContract.stakerNumber();
    for (let i = 0; i < stakerCount; i += 1) {
        const addr = await poolContract.stakerAddress(i);

        const userSummary = await poolContract.userSummary(addr);
        total += userSummary.votes - userSummary.available;
        console.log(`User ${addr} votes`, userSummary.votes, userSummary.available)
        await waitMilliseconds(100);
    }
    return total;
}

async function waitMilliseconds(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}