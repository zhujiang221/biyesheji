package com.phms.controller.user;

import com.phms.pojo.Pet;
import com.phms.pojo.PetDaily;
import com.phms.pojo.User;
import com.phms.service.PetDailyService;
import com.phms.service.PetService;
import org.apache.shiro.SecurityUtils;
import org.apache.shiro.subject.Subject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.interceptor.TransactionAspectSupport;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseBody;

import java.util.Date;

/**
 * 用户宠物管理
 */
@Controller("UserPetController")
@RequestMapping("/user/pet")
public class UserPetController {
    @Autowired
    private PetService petService;
    @Autowired
    private PetDailyService petDailyService;

    private final Logger logger = LoggerFactory.getLogger(this.getClass());
    /**
     * 医生管理宠物页面user/petListDoctor.html
     * 注意：已移除HTML前端，Vue前端使用自己的路由系统，此方法已注释
     */
    // @RequestMapping("/petListDoctor")
    // public String petListDoctor() {
    //     return "user/petListDoctor";
    // }

    /**
     * 普通用户管理宠物页面user/petList.html
     * 注意：已移除HTML前端，Vue前端使用自己的路由系统，此方法已注释
     */
    // @RequestMapping("/petList")
    // public String petList() {
    //     return "user/petList";
    // }
    /**
     * 普通用户返回查询数据
     */
    @RequestMapping("/getAllByLimit")
    @ResponseBody
    public Object getAllByLimit(Pet pojo) {
        Subject subject = SecurityUtils.getSubject();
        User user = (User) subject.getPrincipal();
        pojo.setUserId(user.getId());
        return petService.getAllByLimit(pojo);
    }

    /**
     * 医生返回查询数据
     */
    @RequestMapping("/getAllByLimitDoctor")
    @ResponseBody
    public Object getAllByLimitDoctor(Pet pojo) {
        return petService.getAllByLimit(pojo);
    }

    /**
     * 删除宠物
     */
    @RequestMapping(value = "/del")
    @ResponseBody
    @Transactional
    public String del(Long id, Long type) {
        if (type!=null && type ==2){
            return "app";
        }
        try {
            // 先删除该宠物关联的日志记录，避免留下脏数据
            PetDaily query = new PetDaily();
            query.setPetId(id);
            query.setPage(1);
            query.setLimit(100000);
            Object all = petDailyService.getAllByLimit(query);
            if (all instanceof com.phms.model.MMGridPageVoBean) {
                com.phms.model.MMGridPageVoBean<PetDaily> vo =
                        (com.phms.model.MMGridPageVoBean<PetDaily>) all;
                for (PetDaily daily : vo.getRows()) {
                    petDailyService.deleteById(daily.getId());
                }
            }

            petService.deleteById(id);
            return "SUCCESS";
        } catch (Exception e) {
            logger.error("删除异常", e);
            TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            return "ERROR";
        }
    }

    /**
     * 添加宠物页面user/petAdd.html
     * 注意：已移除HTML前端，Vue前端使用自己的路由系统，此方法已注释
     */
    // @RequestMapping(value = "/add")
    // public String add() {
    //     return "user/petAdd";
    // }

    /**
     * 添加到数据库
     */
    @RequestMapping(value = "/doAdd")
    @ResponseBody
    @Transactional
    public String doAdd(Pet pojo) {
        Subject subject = SecurityUtils.getSubject();
        User user = (User) subject.getPrincipal();
        try {
            pojo.setUserId(user.getId());
            pojo.setCreateTime(new Date());
            petService.add(pojo);
            return "SUCCESS";
        } catch (Exception e) {
            logger.error("添加异常", e);
            TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            return "ERROR";
        }
    }
}
